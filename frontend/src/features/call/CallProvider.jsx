import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { callsApi } from '../../api/calls';
import { useAuth } from '../../auth/useAuth';
import { useRealtime } from '../../realtime/useRealtimeEvent';
import { callErrorMessage } from './callErrors';
import { CallContext, CallLevelsContext } from './CallContext';
import { AudioMixer } from './rtc/AudioMixer';
import { CallSession } from './rtc/CallSession';
import { qualityFromStats, worstQuality } from './rtc/connectionQuality';
import { MediaManager } from './rtc/MediaManager';
import { SignalingChannel } from './rtc/SignalingChannel';
import { sameSet, updateSpeaking } from './rtc/speaking';

const IDLE = { status: 'idle', groupId: null, participants: [], muted: false, deafened: false, error: null };
const VOLUME_KEY = 'hellmione.call.volumes';
const SPEAKING_INTERVAL_MS = 100;
const QUALITY_INTERVAL_MS = 3000;
const ACTIVE_RELOAD_DELAY_MS = 300;

const SOUNDS = { join: '/sounds/login_1.mp3', leave: '/sounds/logout_1.mp3' };

function defaultPlaySound(name) {
  const audio = new Audio(SOUNDS[name]);
  audio.volume = 0.4;
  audio.play().catch(() => {});
}

function readVolumes() {
  try {
    return JSON.parse(window.localStorage.getItem(VOLUME_KEY)) ?? {};
  } catch {
    return {};
  }
}

const defaults = {
  createSession: (options) => new CallSession(options),
  createMedia: () => new MediaManager(),
  createMixer: () => new AudioMixer(),
};

// The current call (one at a time) and the calls going on in the user's groups.
// Bridges the framework-free CallSession to React and plays the remote audio.
export function CallProvider({ children, factories = defaults, playSound = defaultPlaySound }) {
  const { user } = useAuth();
  const { bus, echo } = useRealtime();
  const [call, setCall] = useState(IDLE);
  const [activeCalls, setActiveCalls] = useState({});
  const [speaking, setSpeaking] = useState(() => new Set());
  const [quality, setQuality] = useState('unknown');
  const [volumes, setVolumesState] = useState(readVolumes);
  const [prefs, setPrefs] = useState({ muted: false, deafened: false });
  const [error, setError] = useState('');

  const sessionRef = useRef(null);
  const mediaRef = useRef(null);
  const mixerRef = useRef(null);
  const playingRef = useRef(new Map()); // userId → stream played by the mixer
  const lastLoudRef = useRef(new Map());
  const othersRef = useRef(new Set());
  const reloadTimer = useRef(null);

  const loadActive = useCallback(() => {
    callsApi
      .active()
      .then((calls) => setActiveCalls(Object.fromEntries(calls.map((item) => [item.group_id, item.participant_ids]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    callsApi
      .active()
      .then((calls) => {
        if (!cancelled) setActiveCalls(Object.fromEntries(calls.map((item) => [item.group_id, item.participant_ids])));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Realtime: call state changes and signals
  useEffect(() => {
    const offUpdated = bus.on('call.updated', (data) => {
      clearTimeout(reloadTimer.current);
      reloadTimer.current = setTimeout(loadActive, ACTIVE_RELOAD_DELAY_MS);
      if (sessionRef.current && Number(data?.group_id) === sessionRef.current.groupId) sessionRef.current.refresh();
    });
    return () => {
      offUpdated();
      clearTimeout(reloadTimer.current);
    };
  }, [bus, loadActive]);

  // Keep the mixer in sync with the participants' streams; play join/leave sounds
  const syncAudio = useCallback(
    (snapshot) => {
      const mixer = mixerRef.current;
      const others = new Set();

      snapshot.participants.forEach((participant) => {
        if (participant.self) return;
        others.add(participant.user_id);
        if (mixer && participant.stream && playingRef.current.get(participant.user_id) !== participant.stream) {
          mixer.addRemote(participant.user_id, participant.stream, volumes[participant.user_id] ?? 1);
          playingRef.current.set(participant.user_id, participant.stream);
        }
      });

      playingRef.current.forEach((_, userId) => {
        if (!others.has(userId)) {
          mixer?.remove(userId);
          playingRef.current.delete(userId);
        }
      });

      if (snapshot.status === 'connected') {
        const before = othersRef.current;
        if ([...others].some((id) => !before.has(id))) playSound('join');
        else if ([...before].some((id) => !others.has(id))) playSound('leave');
        othersRef.current = others;
      }
    },
    [playSound, volumes],
  );

  const teardown = useCallback(() => {
    const session = sessionRef.current;
    if (session) echo?.leave?.(`call.${session.groupId}`);
    sessionRef.current = null;
    mixerRef.current?.close();
    mixerRef.current = null;
    playingRef.current = new Map();
    lastLoudRef.current = new Map();
    othersRef.current = new Set();
    setSpeaking(new Set());
    setQuality('unknown');
  }, [echo]);

  const leave = useCallback(async () => {
    const session = sessionRef.current;
    if (!session) return;
    teardown();
    setCall(IDLE);
    playSound('leave');
    await session.leave();
    loadActive();
  }, [teardown, playSound, loadActive]);

  const join = useCallback(
    async (groupId) => {
      if (!user) return;
      if (sessionRef.current?.groupId === groupId) return;
      if (sessionRef.current) await leave();

      setError('');
      const mixer = factories.createMixer();
      mixer.resume();
      mixer.setDeafened(prefs.deafened);
      const media = factories.createMedia();
      const session = factories.createSession({
        groupId,
        selfId: user.id,
        callsApi,
        signaling: new SignalingChannel({ groupId, callsApi, bus }),
        media,
        muted: prefs.muted,
        deafened: prefs.deafened,
      });

      sessionRef.current = session;
      mediaRef.current = media;
      mixerRef.current = mixer;
      session.addEventListener('change', () => {
        if (sessionRef.current !== session) return;
        const snapshot = session.snapshot();
        setCall(snapshot);
        syncAudio(snapshot);
      });

      try {
        await session.join();
      } catch (joinError) {
        teardown();
        setCall(IDLE);
        setError(callErrorMessage(joinError));
        return;
      }

      if (media.stream) mixer.addLocal(user.id, media.stream);
      othersRef.current = new Set(session.snapshot().participants.filter((p) => !p.self).map((p) => p.user_id));
      playSound('join');

      // Presence: notice at once when someone's connection is gone
      echo?.join?.(`call.${groupId}`)?.leaving?.((member) => session.peerLeft(Number(member.id)));
      loadActive();
    },
    [user, leave, factories, prefs, bus, syncAudio, teardown, playSound, echo, loadActive],
  );

  // Speaking indicator
  useEffect(() => {
    if (call.status !== 'connected') return undefined;
    const timer = setInterval(() => {
      const levels = mixerRef.current?.levels() ?? new Map();
      if (call.muted) levels.delete(user?.id);
      const next = updateSpeaking(lastLoudRef.current, levels, Date.now());
      setSpeaking((current) => (sameSet(current, next) ? current : next));
    }, SPEAKING_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [call.status, call.muted, user]);

  // Connection quality (worst peer)
  useEffect(() => {
    if (call.status !== 'connected') return undefined;
    const timer = setInterval(async () => {
      const session = sessionRef.current;
      if (!session) return;
      const others = session.snapshot().participants.filter((p) => !p.self);
      const reports = await Promise.all(others.map((p) => session.getStats(p.user_id).catch(() => new Map())));
      setQuality(others.length ? worstQuality(reports.map(qualityFromStats)) : 'good');
    }, QUALITY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [call.status]);

  // Leave when the tab closes or the user logs out
  useEffect(() => {
    const handleUnload = () => {
      const session = sessionRef.current;
      if (session) callsApi.leave(session.groupId, { keepalive: true }).catch(() => {});
    };
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('pagehide', handleUnload);
      const session = sessionRef.current;
      if (session) {
        session.leave();
        teardown();
      }
    };
  }, [teardown]);

  const toggleMute = useCallback(() => {
    const session = sessionRef.current;
    if (session) session.setMuted(!session.snapshot().muted);
    else setPrefs((current) => ({ muted: !current.muted, deafened: current.muted ? false : current.deafened }));
  }, []);

  const toggleDeafen = useCallback(() => {
    const session = sessionRef.current;
    if (session) {
      const deafened = !session.snapshot().deafened;
      session.setDeafened(deafened);
      mixerRef.current?.setDeafened(deafened);
    } else {
      setPrefs((current) => ({ deafened: !current.deafened, muted: !current.deafened ? true : current.muted }));
    }
  }, []);

  const setVolume = useCallback((userId, volume) => {
    mixerRef.current?.setVolume(userId, volume);
    setVolumesState((current) => {
      const next = { ...current, [userId]: volume };
      try {
        window.localStorage.setItem(VOLUME_KEY, JSON.stringify(next));
      } catch {
        // Not kept between visits
      }
      return next;
    });
  }, []);

  const inCall = call.status !== 'idle';
  const value = useMemo(
    () => ({
      call,
      activeCalls,
      volumes,
      muted: inCall ? call.muted : prefs.muted,
      deafened: inCall ? call.deafened : prefs.deafened,
      error,
      clearError: () => setError(''),
      join,
      leave,
      toggleMute,
      toggleDeafen,
      setVolume,
    }),
    [call, activeCalls, volumes, inCall, prefs, error, join, leave, toggleMute, toggleDeafen, setVolume],
  );
  const levels = useMemo(() => ({ speaking, quality }), [speaking, quality]);

  return (
    <CallContext value={value}>
      <CallLevelsContext value={levels}>{children}</CallLevelsContext>
    </CallContext>
  );
}
