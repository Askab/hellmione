import axios from 'axios';
import DOMHelper from './Helpers/DOMHelper';
import HellmioneConfig from './Config/HellmioneConfig';

/**
 * By Google Gemini
 */
export default class VoiceRoom {
    constructor(roomId, userId) {
        this.roomId = roomId;
        this.userId = userId;
        this.localStream = null;
        this.screenStream = null; // 🎥 ÚJ: Ide mentjük a saját képernyőmegosztásunk streamjét
        this.peers = {}; 
        this.iceServers = { iceServers: [{ urls: window.hellmione.config.webrtc.iceServers[0] }] };
        this.pusher = window.Pusher;
        this.channelName = `private-room-${this.roomId}`;
        this.channel = this.pusher.subscribe(this.channelName);
        
        this.isMuted = window.currentUser.settings.isMuted;
        this.isDeafened = window.currentUser.settings.isDeafened;
        this.localMutes = {};
        this.gainNodes = {};

        this.timerInterval = null;
        this.startTime = null;

        this.prevStats = {
            packetsLost: 0,
            packetsReceived: 0,
            timestamp: 0
        };
        this.networkInterval = null;

        this.init();
    }

    async init() {
        console.log(`🚀 VoiceRoom indítása... Szoba: ${this.roomId}, User: ${this.userId}`);

        window.addEventListener('beforeunload', () => {
           this.leaveRoom();
        });

        await this.startLocalStream();
        this.setupSignaling();
        
        // Jelzés a többieknek: "Beléptem!"
        this.announceEntry();
    }

    refreshUserSettings(){
        this.isMuted = window.currentUser.settings.isMuted;
        this.isDeafened = window.currentUser.settings.isDeafened;
    }

    async startLocalStream() {
        try {
            this.localStream = await navigator.mediaDevices.getUserMedia({
                                audio: {
                                    echoCancellation: true,
                                    noiseSuppression: true,
                                    autoGainControl: true // Ez segít, hogy mindenki hasonló hangerőn szóljon
                                }
                            });
            console.log("🎤 Mikrofon hozzáférés OK.");

            if(this.isMuted == 1){
                console.log("🎤 Mikrofon lekapcsolva.");
                this.localStream.getAudioTracks()[0].enabled = false;
                this.updateMuteUI('me', true);
            }

            if(this.isDeafened == 1){
                console.log("🎤 Süket üzemmód.");
                const remoteAudios = document.querySelectorAll('audio[id^="remote-audio-"]');
                remoteAudios.forEach(audio => {
                    audio.muted = true;
                });
                this.updateDeafenUI('me', true);
            }

            // Jelzés a backendben: "Beléptem!"
            axios.post(window.hellmione.config.urls.voice.join, 
            { 
                group_id: this.roomId,
            })
            .then(response => {
                this.startCallTimer(response.data.data.started_at);
            })
            .catch(error => {
                console.log(error);
            });

        } catch (e) {
            console.error("❌ Mikrofon hiba (Mobilnál HTTPS kell!):", e);
        }

        this.setupAudioAnalysis(this.localStream, (volume) => {
            this.whoIsSpeaking(volume, this.userId);
        });
    }

    whoIsSpeaking(isSpeaking, peerId) {
        const peerObject = document.querySelector('.group-members-list[data-group-id="' + this.roomId + '"] .group-member[data-user-id="' + peerId + '"]');

        if (!peerObject) {
            return;
        }

        let existingIcon = peerObject.querySelector('.speaking-icon');

        if (isSpeaking) {
            if (existingIcon.style.display === 'none') {
                existingIcon.style.display = 'block';
            } else {
                existingIcon.style.opacity = 1;
            }
        } else {
            if (existingIcon) {
                existingIcon.style.opacity = 0;
            }
        }
    }

    cleanUpIcons(){
        console.log('Restore call button');
        let callButton = document.querySelector('#current-group-call-button');
        callButton.classList.remove('in-a-call');
        callButton.querySelector('i').classList.remove('fa-phone-slash');
        callButton.querySelector('i').classList.add('fa-phone');

        callButton.classList.remove('call-action-button');
        document.querySelector('.call-bar').style.display = 'none';

        const screenSharingButton = document.querySelector('.call-bar-screen-sharing-button');
        if(screenSharingButton){
            screenSharingButton.remove();
        }
    }

    async fetchSignalWithRetry(cacheKey, retries = 3, delay = 1000) {
        for (let i = 0; i < retries; i++) {
            try {
                const response = await axios.get(`/webrtc/get-signal/${cacheKey}`);
                if (response.data && response.data.signal) {
                    return response.data.signal; // Megvan az adat, visszatérünk vele!
                }
            } catch (err) {
                // Ha 404-et kaptunk, és van még próbálkozásunk, várunk kicsit
                if (i < retries - 1) {
                    console.warn(`⏳ A cache még nem érhető el (${cacheKey}). Újrapróbálkozás ${i + 1}/${retries}...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                } else {
                    throw err; // Ha az összes próbálkozás elfogyott, elszállunk hibára
                }
            }
        }
    }

    async setupSignaling() {

        this.channel.bind('webrtc-signal', async (incoming) => {
            const msg = incoming.data ? incoming.data : incoming;

            if (String(msg.from) === String(this.userId)) {
                return; 
            }

            console.log("📥 Signal érkezett:", msg.type, "Feladó:", msg.from, "Én vagyok:", this.userId);

            //Get signal
            try {

                if(msg.type === 'signal' && msg.signal.hasCacheKey){

                    msg.signal = await this.fetchSignalWithRetry(msg.signal.cacheKey, 5, 200);
                    console.log("🎯 Signal sikeresen letöltve a Cache-ből!");
                }

            } catch (err) {
                console.error("❌ Minden próbálkozás kudarcba fulladt, a jel nem található a szerveren:", err);
                return;
            }

            const isForMe = msg.to === 'all' || String(msg.to) === String(this.userId);
            if (!isForMe) return;

            if (msg.type === 'user-joined') {
                console.log("🤝 Új résztvevő! Indítom az Offert felé:", msg.from);
                this.createPeerConnection(msg.from, true);
                DOMHelper.playSoundEffect('login_1.mp3');
            }
            else if (msg.type === 'user-left') {
                console.log(`👋 Felhasználó távozott: ${msg.from}`);
                this.closePeerConnection(msg.from, false);
                DOMHelper.playSoundEffect('logout_1.mp3');
            }
            else if (msg.type === 'user-screen-stop') {
                // 🎥 ÚJ: Ha a távoli fél leállította a képernyőmegosztást, töröljük a lejátszóját
                console.log(`📺 ${msg.from} leállította a képernyőmegosztást.`);

                const remoteVideo = document.getElementById(`remote-video-${msg.from}`);
                if (remoteVideo){ 
                    remoteVideo.remove(); 

                    let streamWindow = document.querySelector('.stream-video-container');
                    if (streamWindow) {
                        streamWindow.remove();
                    }

                    window.hellmione.screenSharing.groupId = 0;
                }
            }
            else if (msg.type === 'user-screen-start') {

                console.log(`📺 ${msg.from} elindította a képernyőmegosztást. Újratárgyalás indítása...`);

                // Megkeressük a meglévő PeerConnection-t
                const pc = this.peers[msg.from];
                if (pc) {
                    try {
                        // Kényszerítünk egy új Offer/Answer kört, hogy a meglévő 1 órás 
                        // kapcsolaton belül megnyíljon a videó sáv is!
                        const offer = await pc.createOffer({ offerToReceiveVideo: true });
                        await pc.setLocalDescription(offer);
                        
                        this.sendSignal(msg.from, pc.localDescription, 'signal');
                    } catch (err) {
                        console.error("❌ Hiba a képernyőmegosztás fogadásának előkészítésekor:", err);
                    }
                }
            }
            else if(msg.type === 'user-mute-status') {
                this.updateMuteUI(msg.from, msg.signal.muted);
            } 
            else if(msg.type === 'user-deaf-status') {
                this.updateDeafenUI(msg.from, msg.signal.deafened);
            } 
            else if (msg.type === 'signal' && msg.signal) {

                if (msg.signal.sdp) {
                    console.log("📡 SDP csomag feldolgozása tőle:", msg.from);
                    await this.handleSdp(msg.from, msg.signal);
                } else if (msg.signal.candidate) {
                    console.log("📡 ICE candidate feldolgozása tőle:", msg.from);
                    await this.handleIceCandidate(msg.from, msg.signal);
                }
            }
        });
    }

    announceEntry() {
        setTimeout(() => {
            this.sendSignal('all', null, 'user-joined');
        }, 1500);
    }

    createPeerConnection(peerId, isOffer) {
        if (this.peers[peerId]) return this.peers[peerId];

        console.log(`🛠️ PeerConnection létrehozása: ${peerId} (Offer: ${isOffer})`);
        const pc = new RTCPeerConnection(this.iceServers);
        this.peers[peerId] = pc;

        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                console.log(`➕ Track hozzáadása: ${track.kind}`);
                pc.addTrack(track, this.localStream);
            });
        }

        // 🎥 ÚJ: Ha már aktív a képernyőmegosztásod, amikor az új peer csatlakozik, azt is azonnal küldjük el neki!
        if (this.screenStream) {
            this.screenStream.getTracks().forEach(track => {
                console.log(`➕ Képernyő Track hozzáadása az új peer-hez: ${track.kind}`);
                pc.addTrack(track, this.screenStream);
                window.hellmione.screenSharing.groupId = this.roomId;
            });
        }

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                this.sendSignal(peerId, event.candidate, 'signal');
            }
        };

        // 🎥 ÚJ: Ez kezeli a menet közbeni képernyőmegosztás jelzését!
        pc.onnegotiationneeded = async () => {
            try {
                // 🛡️ KRITIKUS VÉDELMI VONAL: Csak és kizárólag STABLE állapotban szabad helyi Offert indítani!
                // Ha az állapot éppen 'have-remote-offer' vagy 'have-local-offer', akkor az újratárgyalást
                // biztonságosan el kell utasítani, mert az éppen futó SDP tranzakció lezárása 
                // (vagy a Rollback) automatikusan szinkronba hozza a sávokat!
                if (pc.signalingState !== 'stable') {
                    console.log(`⏳ onnegotiationneeded blokkolva. Az állapot nem stable, hanem: ${pc.signalingState}`);
                    return;
                }

                console.log(`🔄 Újratárgyalás szükséges vele: ${peerId}`);
                
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                
                this.sendSignal(peerId, pc.localDescription, 'signal');
            } catch (err) {
                console.error("❌ Újratárgyalási hiba:", err);
            }
        };

        pc.ontrack = (event) => {
            const stream = event.streams[0];
            const track = event.track;

            if (track.kind === 'audio') {
                // Megnézzük, hogy ez a hang a mikrofonból jön-e, vagy egy képernyőmegosztásból
                // Ha a stream.id tartalmazza a képernyőmegosztásra utaló jeleket, vagy ha trükközni kell:
                // A legegyszerűbb, ha megnézzük, van-e már aktív videó elemünk ehhez a peerhez
                let remoteVideo = document.getElementById(`remote-video-${peerId}`);
                
                if (remoteVideo && remoteVideo.srcObject) {
                    console.log(`🔊 Képernyő hang sáv érkezett tőle: ${peerId}. Rákötjük a meglévő videóra.`);
                    
                    // Fogjuk a videó jelenlegi streamjét, és hozzáadjuk ezt a hang tracket!
                    const currentVideoStream = remoteVideo.srcObject;
                    if (!currentVideoStream.getAudioTracks().includes(track)) {
                        currentVideoStream.addTrack(track);
                        
                        // Chrome-ban néha újra kell indítani a srcObject-et, hogy észrevegye az új sávot
                        remoteVideo.srcObject = currentVideoStream;
                    }
                    return; // Kilépünk, nem engedjük rá a sima beszédhangszóróra!
                }

                // Ha nem képernyőhang, akkor ez a normál beszédhang (mikrofon)
                console.log(`🔊 Beszédhang érkezett tőle: ${peerId}`);
                this.playRemoteStream(peerId, stream);

                this.setupAudioAnalysis(stream, (volume) => {
                    this.whoIsSpeaking(volume, peerId);
                });

                this.setupAudioProcessing(peerId, stream);
            } 
            else if (track.kind === 'video') {
                console.log(`📺 Képernyőmegosztás VIDEÓ sáv érkezett tőle: ${peerId}`);
                
                // Létrehozzuk a videó ablakot (ha még nincs)
                this.playRemoteVideo(peerId, stream);
                window.hellmione.screenSharing.groupId = this.roomId;

                // 🚨 IDŐZÍTÉSI TRÜKK: Ha a hang sáv véletlenül ELŐBB érkezett meg, mint a videó, 
                // akkor ellenőrizzük, hogy a PeerConnection-ben van-e már a kapott streamhez hang sáv,
                // és ha igen, azt is beletesszük a videó lejátszójába.
                const audioTracksInConnection = event.receiver.track.kind === 'video' 
                    ? pc.getTransceivers().map(t => t.receiver.track).filter(t => t.kind === 'audio')
                    : [];
                
                // De a legegyszerűbb: a WebRTC adatok szinkronizálódnak, a stream objektum alapból megkapja mindkettőt,
                // ha a playRemoteVideo-ban a video.muted = false és video.volume = 0 felállást használjuk!
            }
        };
        
        this.startNetworkMonitoring(pc);

        if (isOffer) {
            setTimeout(async () => {
                try {
                    console.log(`📡 Offer generálása felé: ${peerId}`);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    this.sendSignal(peerId, pc.localDescription, 'signal');
                    console.log("✅ Offer elküldve a hálózatra.");
                } catch (err) {
                    console.error("❌ Offer hiba:", err);
                }
            }, 1000);
        }

        pc.oniceconnectionstatechange = () => {
            if (pc.iceConnectionState === 'disconnected' || 
                pc.iceConnectionState === 'failed' || 
                pc.iceConnectionState === 'closed') {
                
                console.log("📡 Kapcsolat megszakadt a peer-rel:", peerId);
                this.closePeerConnection(peerId, false); 
                this.leaveBackend(peerId);
            }
        }

        this.sendSignal('all', { deafened: this.isDeafened }, 'user-deaf-status');
        this.sendSignal('all', { muted: this.isMuted }, 'user-mute-status');

        return pc;
    }

    // 🎥 ÚJ FÜGGVÉNY: Kezeli a bejövő videó stream megjelenítését
    // 🎥 FÜGGVÉNY: Kezeli a bejövő videó stream megjelenítését natív szoftveres hangerővel
    playRemoteVideo(peerId, stream) {
        // Megkeressük a felhasználó kártyáját és hozzácsatoljuk a videót
        const peerObject = document.querySelector(`.group-member[data-user-id="${peerId}"]`);
        let video = document.getElementById(`remote-video-${peerId}`);

        if (!video) {
            video = document.createElement('video');
            video.id = `remote-video-${peerId}`;
            video.autoplay = true;
            video.playsInline = true;
            
            // 🚨 KRITIKUS: Nem a muted=true-t használjuk (az letiltaná a szabályzást Chrome-ban),
            // hanem a szoftveres hangerőt vesszük le 0-ra, hogy kicsiben, a kártyán még ne üvöltsön.
            video.muted = false;
            video.volume = 0;

            video.addEventListener('click', (streamVideoEvent) => {

                if(video.parentElement.classList.contains('stream-video-container')){
                    streamVideoEvent.target.requestFullscreen();
                } else {

                    let homeRightContainer = document.querySelector('.home-right-container');
                    let currentGroupHeaderContainer = document.querySelector(`.current-group-header-container`);

                    if(currentGroupHeaderContainer != null){

                        let streamVideoContainer = document.createElement('div');
                        streamVideoContainer.classList.add('stream-video-container');
                        streamVideoContainer.appendChild(video);

                        homeRightContainer.appendChild(streamVideoContainer);
                        
                        // Amikor nagyba tesszük, felvisszük a hangerőt 100%-ra
                        video.volume = 1;

                        //Stream video controller
                        let streamVideoControllerContainer = document.createElement('div');
                        streamVideoControllerContainer.classList.add('stream-video-controller-container');

                        let streamVolumeInput = document.createElement('input');
                        streamVolumeInput.type = 'range';
                        streamVolumeInput.min = 0;
                        streamVolumeInput.max = 1;
                        streamVolumeInput.step = 0.01;
                        streamVolumeInput.value = video.volume; // Átveszi a videó aktuális hangerejét

                        //Volume in percent
                        let streamVolumeInputPercent = document.createElement('span');
                        streamVolumeInputPercent.classList.add('stream-volume-input-percent');
                        streamVolumeInputPercent.innerText = `${Math.round(video.volume * 100)}%`;

                        // 🟢 GOLYÓÁLLÓ HANGERŐ ÁLLÍTÁS: Közvetlenül a videó elem natív volume tulajdonságát bántjuk!
                        streamVolumeInput.addEventListener('input', () => {
                            video.volume = parseFloat(streamVolumeInput.value);
                            console.log(`📺 NATIVE VIDEO VOLUME: ${video.volume}`);
                            streamVolumeInputPercent.innerText = `${Math.round(video.volume * 100)}%`;
                        });

                        //Mute button
                        let streamVideoControllerMuteButton = document.createElement('button');
                        streamVideoControllerMuteButton.classList.add('stream-video-controller-mute-button');
                        streamVideoControllerMuteButton.classList.add('btn-hellmione');

                        //Mute button icon
                        let streamVideoControllerMuteButtonIcon = document.createElement('i');
                        streamVideoControllerMuteButtonIcon.className = 'fas fa-volume-mute';
                        streamVideoControllerMuteButton.appendChild(streamVideoControllerMuteButtonIcon);

                        let lastVolume = 1;
                        streamVideoControllerMuteButton.addEventListener('click', () => {
                            if (video.volume > 0) {
                                lastVolume = video.volume;
                                video.volume = 0;
                                streamVolumeInput.value = 0;
                                streamVideoControllerMuteButton.classList.add('muted');
                                streamVideoControllerMuteButtonIcon.className = 'fas fa-volume-off';
                                streamVolumeInputPercent.innerText = '0%';
                            } else {
                                video.volume = lastVolume;
                                streamVolumeInput.value = lastVolume;
                                streamVideoControllerMuteButton.classList.remove('muted');
                                streamVideoControllerMuteButtonIcon.className = 'fas fa-volume-mute';
                                streamVolumeInputPercent.innerText = `${Math.round(lastVolume * 100)}%`;
                            }
                        });

                        //Close button
                        let streamVideoControllerCloseButton = document.createElement('button');
                        streamVideoControllerCloseButton.classList.add('stream-video-controller-close-button');
                        streamVideoControllerCloseButton.classList.add('btn-hellmione');

                        streamVideoControllerCloseButton.addEventListener('click', () => {
                            let currentPeerObject = document.querySelector(`.group-member[data-user-id="${peerId}"]`);

                            // Kicsiben újra elnémítjuk szoftveresen (hangerő = 0)
                            video.volume = 0;

                            if (currentPeerObject) {
                                currentPeerObject.querySelector('.group-member-upper-container').appendChild(video);
                                console.log('big stream closed: ', currentPeerObject.querySelector('.group-member-upper-container'));
                            } else {
                                let callBarStreamContainer = document.createElement('div');
                                callBarStreamContainer.classList.add('call-bar-stream-container');
                                callBarStreamContainer.appendChild(video);
                                document.querySelector('call-bar').appendChild(callBarStreamContainer);
                            }
                            streamVideoContainer.remove();
                        });

                        //Close button icon
                        let streamVideoControllerCloseButtonIcon = document.createElement('i');
                        streamVideoControllerCloseButtonIcon.className = 'fas fa-times';
                        streamVideoControllerCloseButton.appendChild(streamVideoControllerCloseButtonIcon);

                        // 🟢 DOM JAVÍTÁS: Szabályos sorrendben fűzzük be az elemeket a tárolóba, nem az inputba!
                        streamVideoControllerContainer.appendChild(streamVolumeInput);
                        streamVideoControllerContainer.appendChild(streamVideoControllerMuteButton);
                        streamVideoControllerContainer.appendChild(streamVolumeInputPercent);
                        streamVideoControllerContainer.appendChild(streamVideoControllerCloseButton);
                        streamVideoContainer.appendChild(streamVideoControllerContainer);
                        
                        //Append after header container
                        homeRightContainer.insertBefore(streamVideoContainer, currentGroupHeaderContainer.nextElementSibling);
                    }
                }
            });
            
            video.className = 'remote-screen-viewport'; 

            if (peerObject) {
                peerObject.querySelector('.group-member-upper-container').appendChild(video);
            } else {
                document.body.appendChild(video); // Fallback
            }

            let videoBackup = video.cloneNode(true);
            videoBackup.srcObject = stream;
            videoBackup.volume = 0;
            videoBackup.muted = true;
            videoBackup.classList.add(`remote-video-${peerId}-group-${this.roomId}-backup`);
            videoBackup.classList.add('remote-screen-viewport');
            videoBackup.style = 'display: none !important;';
            document.body.appendChild(videoBackup);
            
        }
        video.srcObject = stream;
    }

    // 🎥 ÚJ FÜGGVÉNY: Elindítja a képernyő vagy játék megosztását
    async startScreenShare() {
        try {
            console.log("🎮 Képernyőmegosztás kérése...");
            this.screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    width: { ideal: 1280, max: 1920 },
                    height: { ideal: 720, max: 1080 },
                    frameRate: { ideal: 30, max: 60 } // Játékhoz a 30 vagy 60 FPS tökéletes
                },
                audio: {
                    echoCancellation: false, // Játék hangnál ne szűrjön visszhangot
                    noiseSuppression: false,
                    autoGainControl: false
                }
            });

            const videoTrack = this.screenStream.getVideoTracks()[0];
            
            // Ha a felhasználó a rendszerhangot (tab audio/system audio) is megosztja, az is jön vele
            const audioTrack = this.screenStream.getAudioTracks()[0];

            // Rápakoljuk az új trackeket az összes létező peer kapcsolatunkra
            Object.values(this.peers).forEach(pc => {
                if (videoTrack) pc.addTrack(videoTrack, this.screenStream);
                if (audioTrack) pc.addTrack(audioTrack, this.screenStream);
            });

            this.sendSignal('all', null, 'user-screen-start');

            window.hellmione.screenSharing.groupId = this.roomId;
            const screenSharingButton = document.querySelector('.call-bar-screen-sharing-button');

            if(screenSharingButton){
                screenSharingButton.querySelector('i').classList.remove('fa-desktop');
                screenSharingButton.querySelector('i').classList.add('fa-stop');
                screenSharingButton.style.color = 'red';
            }

            // Ha a felhasználó a böngésző gyári leállító gombjára nyom (pl. "Stop sharing" felül)
            videoTrack.onended = () => {
                this.stopScreenShare();
            };

            console.log("✅ Sikeres képernyőmegosztás indítás!");
        } catch (err) {

            window.hellmione.screenSharing.groupId = 0;
            console.error("❌ Nem sikerült elindítani a képernyőmegosztást:", err);
        }
    }

    // 🎥 ÚJ FÜGGVÉNY: Leállítja a képernyőmegosztást és jelzi a többieknek
    stopScreenShare() {

        if (this.screenStream) {
            console.log("🛑 Képernyőmegosztás leállítása...");
            this.screenStream.getTracks().forEach(track => track.stop());
            this.screenStream = null;

            // Küldünk egy egyedi szignált, hogy a többiek azonnal lebonthassák a <video> ablakot
            this.sendSignal('all', null, 'user-screen-stop');

            window.hellmione.screenSharing.groupId = 0;

            // Amikor LEÁLLÍTOD a képernyőmegosztást:
            Object.values(this.peers).forEach(pc => {
                // Eltávolítjuk a trackeket a kapcsolatokból
                pc.getSenders().forEach(sender => {
                    // Ha ez a screen share trackje (pl. videó, és nem a webkamera)
                    if (sender.track && sender.track.kind === 'video') { 
                        pc.removeTrack(sender);
                    }
                });
            });

            this.screenStream = null;
            // Értesítjük a többieket, hogy takarítsanak ki ők is!
            this.sendSignal('all', null, 'user-screen-stop');

            // Fontos: a régi streamet is lőjük le teljesen!
            if (this.screenStream) {
                this.screenStream.getTracks().forEach(track => track.stop());
            }

            const screenSharingButton = document.querySelector('.call-bar-screen-sharing-button');
            if(screenSharingButton){
                screenSharingButton.classList.remove('.in-a-call');
                screenSharingButton.querySelector('i').classList.remove('fa-stop');
                screenSharingButton.querySelector('i').classList.add('fa-desktop');
                screenSharingButton.style.color = 'black';
            }
        }
    }

    closePeerConnection(peerId) {
        if (this.peers[peerId]) {
            console.log(`🧹 Takarítás: Peer ${peerId} lezárása.`);
            
            this.peers[peerId].close();
            delete this.peers[peerId];

            const remoteAudio = document.getElementById(`remote-audio-${peerId}`);
            if (remoteAudio) remoteAudio.remove();

            // 🎥 ÚJ: Ha volt kint videó ablak az illetőtől, azt is töröljük
            const remoteVideo = document.getElementById(`remote-video-${peerId}`);
            if (remoteVideo) remoteVideo.remove();

            const speakingIcon = document.querySelector('.group-member[data-user-id="' + peerId + '"] .speaking-icon');
            if (speakingIcon) {
                speakingIcon.style.display = 'none';
            }
        }
    }

    leaveBackend(peerId) {
        axios.post(window.hellmione.config.urls.voice.leave, 
            { 
                group_id: this.roomId,
                user_id: peerId 
            })
            .then(response => {})
            .catch(error => {});
    }

    leaveRoom() {
        console.log("🚪 Kilépés a szobából...");

        // 🎥 ÚJ: Első lépésként lőjük le a képernyőmegosztást, ha fut
        this.stopScreenShare();

        this.sendSignal('all', null, 'user-left');

        this.sendSignal('all', { deafened: false }, 'user-deaf-status');
        this.sendSignal('all', { muted: false }, 'user-mute-status');

        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            console.log("🎤 Mikrofon leállítva.");
        }

        Object.keys(this.peers).forEach(peerId => {
            this.closePeerConnection(peerId);

            /**
             * 🎥 ÚJ: Ha volt kint videó ablak az illetőtől, azt is töröljük
             */
            let videoObject = document.querySelector(`.remote-video-${peerId}`);
            if (videoObject) videoObject.remove();

            /**
             * 🎥 ÚJ: Ha volt kint beckup videó ablak az illetőtől, azt is töröljük
             */
            let videoBackupObject = document.querySelector(`.remote-video-${peerId}-backup`);
            if (videoBackupObject) videoBackupObject.remove();
        });

        if (this.channel) {
            this.channel.unbind_all();
            this.pusher.unsubscribe(this.channelName);
            console.log("📡 Pusher kapcsolat lezárva.");
        }

        this.stopCallTimer();
        this.leaveBackend(this.userId);

        const speakingIcon = document.querySelector('.group-member[data-user-id="' + this.userId + '"] .speaking-icon');
        if (speakingIcon) {
            speakingIcon.style.display = 'none';
        }
    }

    async handleSdp(peerId, sdp) {
        console.log(`📩 SDP feldolgozása tőle: ${peerId}`);

        if (!sdp || !sdp.sdp) {
            console.log("⏳ Üres szignál, megállítjuk a feldolgozást.");
            return;
        }

        let fixedSdp = sdp.sdp.split('\n').map(line => {
            line = line.trim();
            return line.length > 0 ? line + '\r\n' : '';
        }).join('');
        
        sdp.sdp = fixedSdp;
        sdp.sdp = this.optimizeOpus(sdp.sdp);
        sdp.sdp = this.limitBandwidth(sdp.sdp, 32);
        
        let pc = this.peers[peerId];
        if (!pc) {
            pc = this.createPeerConnection(peerId, false);
        }

        // 🛡️ 1. VÉDELMI VONAL: Ha már STABLE vagyunk, a duplikált Answer csomagokat eldobjuk
        if (sdp.type === 'answer' && pc.signalingState === 'stable') {
            console.warn(`⚠️ Későn érkező vagy duplikált Answer tőle: ${peerId}. Eldobjuk.`);
            return;
        }

        // 🛡️ 2. VÉDELMI VONAL: WebRTC Glare (Ütközés) kezelése a Polite Peer mintával
        const isOfferCollision = (sdp.type === 'offer' && (pc.signalingState !== 'stable' || pc.localDescription?.type === 'offer'));
        
        if (isOfferCollision) {
            // Eldöntjük, hogy mi vagyunk-e az udvarias (polite) fél.
            // Például: Ha az én userId-m kisebb, mint a feladóé, akkor én engedek!
            const amIPolite = Number(this.userId) < Number(peerId);

            if (!amIPolite) {
                // Ha NEM én vagyok az udvarias, akkor egyszerűen eldobjuk a túloldal offerét, 
                // mert a miénk fog győzni.
                console.warn(`⚔️ Glare ütközés tőle: ${peerId}. Én vagyok a domináns, eldobom a távoli Offert.`);
                return;
            } else {
                // Ha ÉN vagyok az udvarias fél, akkor feladjuk a saját offerünket!
                // A rollback parancs visszaállítja a PeerConnection-t stable állapotba,
                // mintha mi meg sem szólaltunk volna, így azonnal fel tudjuk dolgozni a távoli Offert!
                console.warn(`🛡️ Glare ütközés tőle: ${peerId}. Udvarias vagyok, visszavonom a saját Offerem (Rollback)...`);
                try {
                    await pc.setLocalDescription({ type: 'rollback' });
                } catch (err) {
                    console.error("Rollback hiba, megpróbáljuk implicit kezelni:", err);
                }
                // Miután visszaálltunk stable-be, a kód futhat tovább lefelé, hogy beállítsa a távoli Offert!
            }
        }

        try {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            
            // Pufferelt ICE candidate-ek feldolgozása
            if (pc.iceQueue && pc.iceQueue.length > 0) {
                console.log(`🚀 Pufferelt ICE Candidate-ek feldolgozása hozzá (${pc.iceQueue.length} db)...`);
                while (pc.iceQueue.length > 0) {
                    const candidate = pc.iceQueue.shift();
                    await pc.addIceCandidate(candidate).catch(err => 
                        console.error("❌ Hiba a pufferelt ICE hozzáadásakor:", err)
                    );
                }
            }

            if (sdp.type === 'offer') {
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                
                console.log(`📤 Nyers Answer küldése vissza neki: ${peerId}`);
                this.sendSignal(peerId, pc.localDescription, 'signal');
            }
        } catch (e) {
            console.error("❌ Kritikus hiba az SDP során:", e);
        }
    }

    async handleIceCandidate(peerId, candidate) {
        const pc = this.peers[peerId];
        if (pc) await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }

    async sendSignal(to, signalData, type) {
        try {

            await axios.post('/webrtc/signal', {
                roomId: this.roomId,
                from: this.userId,
                to: to,
                type: type,
                signal: signalData
            });
        } catch (e) {
            console.error("❌ Signal küldési hiba:", e);
        }
    }

    playRemoteStream(peerId, stream) {
        console.log(`🎬 Audio lejátszása tőle: ${peerId}`);
        let audio = document.getElementById(`remote-audio-${peerId}`);
        if (!audio) {
            audio = document.createElement('audio');
            audio.id = `remote-audio-${peerId}`;
            audio.autoplay = true;
            audio.controls = true; 
            audio.muted = true;
            audio.style.display = 'none';
            document.body.appendChild(audio);

            if (this.isDeafened == 1) {
                audio.muted = true;
            }
        }
        audio.srcObject = stream;
        
        audio.play().then(() => {
            console.log("🔊 SIKER: A hang elindult!");
        }).catch(err => {
            console.warn("🔇 A böngésző blokkolja az automatikus hangot. Kattints az oldalra!", err);
        });
    }

    setupAudioAnalysis(stream, callback) {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let isSpeaking = false;

        const checkVolume = () => {
            analyser.getByteFrequencyData(dataArray);
            let max = 0;
            for (let i = 0; i < dataArray.length; i++) {
                if (dataArray[i] > max) max = dataArray[i];
            }

            const threshold = HellmioneConfig.voiceSpeakThreshold; 

            if (max > threshold && !isSpeaking) {
                isSpeaking = true;
                callback(true);
            } else if (max <= threshold && isSpeaking) {
                isSpeaking = false;
                callback(false);
            }

            requestAnimationFrame(checkVolume);
        };

        checkVolume();
    }

    toggleMute() {
        this.refreshUserSettings();
        if (!this.localStream) return;

        const audioTrack = this.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = (this.isMuted == 1 ? false : true);
            this.sendSignal('all', { muted: this.isMuted }, 'user-mute-status');
            this.updateMuteUI('me', this.isMuted);
        }
    }

    toggleDeafen() {
        this.refreshUserSettings();
        let gainNodesKeys = Object.keys(this.gainNodes);

        gainNodesKeys.forEach(peerId => {
            if(this.gainNodes[peerId] == undefined) return;

            if(this.gainNodes[peerId].gain.value > 0) {
               this.localMutes[peerId] = this.gainNodes[peerId].gain.value; 
            }
            
            this.gainNodes[peerId].gain.value = this.isDeafened == 1 ? 0 : this.localMutes[peerId] || 0.5;
        });

        this.sendSignal('all', { deafened: this.isDeafened }, 'user-deaf-status');
        this.updateDeafenUI('me', this.isDeafened);
    }

    updateMuteUI(userId, isMuted) {
        const selector = userId === 'me' 
            ? '.group-member[data-user-id="' + this.userId + '"]' 
            : '.group-member[data-user-id="' + userId + '"]';
        
        const peerObject = document.querySelector(selector);
        if (!peerObject) return;

        let muteIcon = peerObject.querySelector('.mute-icon');

        if (isMuted == 1) {
            if (!muteIcon) {
                muteIcon = document.createElement('i');
                muteIcon.className = 'fas fa-microphone-slash mute-icon';
                muteIcon.style.color = 'red';
                peerObject.querySelector('.group-member-upper-container').prepend(muteIcon);
            }
        } else {
            if (muteIcon) muteIcon.remove();
        }
    }

    updateDeafenUI(userId, isDeafened) {
        const selector = userId === 'me' 
            ? '.group-member[data-user-id="' + this.userId + '"]' 
            : '.group-member[data-user-id="' + userId + '"]';
        
        const peerObject = document.querySelector(selector);
        if (!peerObject) return;

        let deafIcon = peerObject.querySelector('.deaf-icon');

        if (isDeafened == 1) {
            if (!deafIcon) {
                deafIcon = document.createElement('i');
                deafIcon.className = 'fas fa-headphones deaf-icon'; 
                deafIcon.style.color = 'red';
                peerObject.querySelector('.group-member-upper-container').prepend(deafIcon);
            }
        } else {
            if (deafIcon) deafIcon.remove();
        }
    }

    startCallTimer(started_at) {
        this.startTime = new Date( parseInt(started_at) ).getTime();
        const timerElement = document.getElementById('call-duration');

        if (!timerElement) return;

        this.timerInterval = setInterval(() => {
            const delta = Date.now() - this.startTime; 
            timerElement.innerText = this.formatTime(delta);
        }, 1000);
    }

    formatTime(ms) {
        const seconds = Math.floor((ms / 1000) % 60);
        const minutes = Math.floor((ms / (1000 * 60)) % 60);
        const hours = Math.floor((ms / (1000 * 60 * 60)));

        const pad = (num) => num.toString().padStart(2, '0');

        if (hours > 0) {
            return `${hours}:${pad(minutes)}:${pad(seconds)}`;
        }
        return `${pad(minutes)}:${pad(seconds)}`;
    }

    stopCallTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;

            const timerElement = document.getElementById('call-duration');
            if (timerElement) timerElement.innerText = '00:00';
        }
    }

    limitBandwidth(sdp, kbps) {
        return sdp.replace(/a=mid:0\r\n/g, `a=mid:0\r\nb=AS:${kbps}\r\n`);
    }

    optimizeOpus(sdp) {
        return sdp.replace(/useinbandfec=1/g, 'useinbandfec=1;stereo=0;maxaveragebitrate=24000;sprop-stereo=0');
    }

    startNetworkMonitoring(peerConnection) {
        if(this.networkInterval){
            clearInterval(this.networkInterval);
            this.networkInterval = null;
        }

        console.log("📶 Network monitoring started.");

        this.networkInterval = setInterval(async () => {
            const stats = await peerConnection.getStats();
            
            stats.forEach(report => {
                if (report.type === 'inbound-rtp' && report.kind === 'audio') {
                    const deltaLost = report.packetsLost - this.prevStats.packetsLost;
                    const deltaReceived = report.packetsReceived - this.prevStats.packetsReceived;
                    const totalInPeriod = deltaLost + deltaReceived;

                    let packetLossPercent = 0;
                    if (totalInPeriod > 0) {
                        packetLossPercent = (deltaLost / totalInPeriod) * 100;
                    }

                    this.prevStats.packetsLost = report.packetsLost;
                    this.prevStats.packetsReceived = report.packetsReceived;

                    this.updateNetworkUI(packetLossPercent, report.jitter);
                }

                if (report.type === 'candidate-pair' && report.state === 'succeeded') {
                    if (report.currentRoundTripTime !== undefined) {
                        const ping = Math.round(report.currentRoundTripTime * 1000);
                        this.updatePingUI(ping);
                    }
                }
            });
        }, 2500); 
    }

    stopNetworkMonitoring() {
        if (this.networkInterval) {
            clearInterval(this.networkInterval);
            this.networkInterval = null;
            console.log("📶 Network monitoring stopped.");
            const container = document.getElementById('network-status');
            container.style.display = 'none';
        }
    }

    updateNetworkUI(loss, jitter) {
        const container = document.getElementById('network-status');
        if (!container) return;
        container.style.display = 'flex';
        container.classList.remove('good', 'mid', 'bad');

        if (loss < 2 && jitter < 0.03) {
            container.classList.add('good'); 
        } else if (loss < 8 || jitter < 0.1) {
            container.classList.add('mid');  
        } else {
            container.classList.add('bad');  
        }
    }

    updatePingUI(ping) {
        const pingElement = document.getElementById('ping-display');
        if (pingElement) {
            pingElement.innerText = `Ping: ${ping} ms`;
            
            if (ping < 50) pingElement.style.color = '#2ecc71';      
            else if (ping < 150) pingElement.style.color = '#f1c40f'; 
            else pingElement.style.color = '#e74c3c';                 
        }
    }

    resetVolume(peerId, sliderElement) {
        sliderElement.value = 0.5; 
        this.changeUserVolume(peerId, 0.5);
    }

    toggleLocalMute(peerId) {
        const audioElement = document.getElementById(`remote-audio-${peerId}`);
        const slider = document.querySelector(`.group-member[data-user-id="${peerId}"] .volume-popover .user-volume-slider`);
        const icon = document.querySelector(`.group-member[data-user-id="${peerId}"] .volume-popover .vol-icon`);

        if (!audioElement || !slider || !icon) return;

        if (this.gainNodes[peerId].gain.value > 0) {
            this.localMutes[peerId] = this.gainNodes[peerId].gain.value; 
            slider.value = 0;
            icon.className = 'fas fa-volume-mute vol-icon';
            icon.style.color = '#e74c3c'; 

            if (this.gainNodes[peerId]) {
                this.gainNodes[peerId].gain.value = 0;
            }

            console.log(`🔇 ${peerId} hangereje németvas`, this.gainNodes[peerId].gain.value);
            
        } else {
            const previousVolume = this.localMutes[peerId] || 0.5; 
            slider.value = previousVolume;
            icon.className = 'fas fa-volume-up vol-icon';
            icon.style.color = 'white'; 

            if (this.gainNodes[peerId]) {
                this.gainNodes[peerId].gain.value = previousVolume;
            }
        }
    }

    setupAudioProcessing(peerId, stream) {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const source = audioContext.createMediaStreamSource(stream);
        const gainNode = audioContext.createGain();

        gainNode.gain.value = 1.0; 

        source.connect(gainNode);
        gainNode.connect(audioContext.destination);

        this.gainNodes[peerId] = gainNode;
    }

    setUserBoost(peerId, boostValue) {
        if (this.gainNodes[peerId]) {
            this.gainNodes[peerId].gain.value = boostValue;
            const label = document.querySelector(`.group-member[data-user-id="${peerId}"] .volume-popover .boost-label`);
            if (label) label.innerText = parseInt(boostValue * 100) + `%`;
            console.log(`🚀 ${peerId} hangereje felerősítve: ` + parseInt(boostValue * 100) + `%`);
        }
    }
}