// Voice activity: who is speaking, from audio levels (0–1) sampled every ~100 ms.
// A speaker stays "speaking" for `holdMs` after going quiet, so the ring doesn't flicker.

export const SPEAKING_THRESHOLD = 0.06;
export const SPEAKING_HOLD_MS = 400;

/**
 * @param {Map<string|number, number>} lastLoud  id → time it was last above the threshold (updated in place)
 * @param {Map<string|number, number>} levels    id → current level
 * @returns {Set} ids speaking now
 */
export function updateSpeaking(lastLoud, levels, now, { threshold = SPEAKING_THRESHOLD, holdMs = SPEAKING_HOLD_MS } = {}) {
  levels.forEach((level, id) => {
    if (level >= threshold) lastLoud.set(id, now);
  });

  const speaking = new Set();
  lastLoud.forEach((time, id) => {
    if (!levels.has(id)) lastLoud.delete(id);
    else if (now - time <= holdMs) speaking.add(id);
  });
  return speaking;
}

export function sameSet(a, b) {
  return a.size === b.size && [...a].every((item) => b.has(item));
}
