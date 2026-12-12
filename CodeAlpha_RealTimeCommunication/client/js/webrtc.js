/**
 * WebRTC + Socket.io client for room.html (mesh topology, up to 4 participants).
 *
 * ── WebRTC HANDSHAKE (offer / answer / ICE) ──────────────────────────────
 * 1. The client opens a Socket.io connection with the JWT in the handshake and
 *    emits `join-room`. The server validates the token, checks the room exists,
 *    adds the socket to the room and replies with `room-users` (existing peers).
 * 2. The NEWCOMER is the offerer: for every existing peer it creates an
 *    RTCPeerConnection, adds its local tracks, creates an SDP offer and sends
 *    `offer { to, sdp }` through the signaling server.
 * 3. An EXISTING peer receives `offer`, creates its RTCPeerConnection, calls
 *    setRemoteDescription(offer), then createAnswer()/setLocalDescription() and
 *    sends `answer { to, sdp }` back. The newcomer calls setRemoteDescription.
 * 4. Both sides trickle ICE candidates (`ice-candidate`) as they are gathered.
 *    Candidates may arrive before the remote description is set, so they are
 *    queued and flushed after setRemoteDescription().
 * 5. ICE finds a network path (host / srflx via STUN / relay via TURN). Once it
 *    connects, media flows peer-to-peer, encrypted with DTLS-SRTP by WebRTC.
 * 6. On leave/disconnect the server emits `user-left`; peers close the
 *    RTCPeerConnection, data channel and remove the tile.
 *
 * MESH: every participant connects to every other one, so each client encodes
 * and uploads N-1 streams. Fine for <= 4 users. For larger rooms use an SFU
 * (mediasoup / LiveKit) - see README.
 */
(() => {
  const UI = window.UI;
  const {
    $, toast, setStatus, createTile, removeTile, attachStream,
    setTileMutedIndicator, setTileCameraOff, setTileLabel,
    addChatMessage, showPanel
  } = UI;

  const DEFAULT_ICE = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  const roomId = new URLSearchParams(window.location.search).get('id');

  const token = localStorage.getItem('ca_token');
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('ca_user') || 'null');
  } catch (_) {
    user = null;
  }
  if (!token || !user) {
    // Preserve the invite code so the lobby can prefill it after sign-in.
    window.location.replace('/index.html' + (roomId ? '?room=' + encodeURIComponent(roomId) : ''));
    return;
  }
  if (!roomId) {
    window.location.replace('/index.html');
    return;
  }

  $('room-id-display').textContent = roomId;
  document.title = 'Room ' + roomId + ' - CodeAlpha Meet';

  // socketId -> { pc, name, dataChannel, remoteStream, pendingCandidates, iceRestarted }
  const peers = new Map();
  const peerNames = new Map();

  let localStream = null;
  let screenStream = null;
  let socket = null;
  let iceServers = DEFAULT_ICE.slice();
  let audioEnabled = true;
  let videoEnabled = true;
  let isScreenSharing = false;
  let leaving = false;

  function peerName(id) {
    const entry = peers.get(id);
    return (entry && entry.name) || peerNames.get(id) || 'Participant';
  }

  function getCameraTrack() {
    if (!localStream) return null;
    return localStream.getVideoTracks().find((t) => t.readyState === 'live') || null;
  }

  function getOutgoingVideoTrack() {
    if (isScreenSharing && screenStream) {
      const track = screenStream.getVideoTracks()[0];
      if (track) return track;
    }
    return getCameraTrack();
  }

  async function fetchIceConfig() {
    try {
      const res = await fetch('/api/config/ice', {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.iceServers) && data.iceServers.length) iceServers = data.iceServers;
      }
    } catch (err) {
      console.warn('[ice] using default STUN servers:', err.message);
    }
  }

  async function getLocalMedia() {
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
    } catch (err) {
      console.warn('[media] camera+mic unavailable:', err.name || err.message);
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
        videoEnabled = false;
        $('btn-cam').classList.add('off');
        $('btn-cam').setAttribute('aria-pressed', 'false');
        toast('Camera unavailable - joined with microphone only.', 'warn');
      } catch (err2) {
        console.warn('[media] microphone also unavailable:', err2.name || err2.message);
        localStream = new MediaStream();
        audioEnabled = false;
        videoEnabled = false;
        $('btn-cam').classList.add('off');
        $('btn-mic').classList.add('off');
        $('btn-cam').setAttribute('aria-pressed', 'false');
        $('btn-mic').setAttribute('aria-pressed', 'false');
        toast('No camera or microphone found. You can still chat, draw and share files.', 'warn');
      }
    }

    createTile({ id: 'local', label: (user.name || 'You') + ' (You)', muted: true, mirror: true });
    attachStream('local', localStream);
    const hasVideo = localStream.getVideoTracks().some((t) => t.readyState === 'live');
    setTileCameraOff('local', !hasVideo);
    setTileMutedIndicator('local', !audioEnabled);
  }

  /* ------------------------- Peer connections ------------------------- */

  function addLocalTracks(pc) {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((track) => pc.addTrack(track, localStream));

    const videoTrack = getOutgoingVideoTrack();
    if (videoTrack) {
      const sourceStream = isScreenSharing && screenStream ? screenStream : localStream;
      pc.addTrack(videoTrack, sourceStream);
    }
  }

  function createPeerConnection(peerId, name) {
    if (peers.has(peerId)) {
      if (name) peers.get(peerId).name = name;
      return peers.get(peerId).pc;
    }

    peerNames.set(peerId, name);
    createTile({ id: peerId, label: name, muted: false, mirror: false });

    const pc = new RTCPeerConnection({ iceServers, bundlePolicy: 'max-bundle' });
    const entry = {
      pc,
      name,
      dataChannel: null,
      remoteStream: new MediaStream(),
      pendingCandidates: [],
      iceRestarted: false
    };
    peers.set(peerId, entry);

    addLocalTracks(pc);

    // Remote media arrives here. One MediaStream per peer is kept so that both
    // the normal tile and a screen-share tile can share it. When a sender uses
    // replaceTrack() (screen sharing) a browser may re-fire ontrack with a new
    // track, so keep at most one track per kind to avoid showing a stale one.
    pc.ontrack = (event) => {
      const addOrReplace = (track) => {
        entry.remoteStream
          .getTracks()
          .filter((t) => t.kind === track.kind && t.id !== track.id)
          .forEach((t) => entry.remoteStream.removeTrack(t));
        if (!entry.remoteStream.getTracks().some((t) => t.id === track.id)) {
          entry.remoteStream.addTrack(track);
        }
      };

      const streams = event.streams && event.streams.length ? event.streams : null;
      if (streams) streams[0].getTracks().forEach(addOrReplace);
      if (event.track) addOrReplace(event.track);

      attachStream(peerId, entry.remoteStream);
      attachStream('screen-' + peerId, entry.remoteStream);

      const videoTrack = entry.remoteStream.getVideoTracks()[0];
      if (!videoTrack) {
        setTileCameraOff(peerId, true);
      } else if (!isRemoteScreenSharing(peerId)) {
        setTileCameraOff(peerId, videoTrack.muted || !videoTrack.enabled);
        // Ignore mute/unmute churn while the peer is screen sharing; the main
        // tile must stay a placeholder then (the screen tile shows the content).
        videoTrack.onmute = () => {
          if (!isRemoteScreenSharing(peerId)) setTileCameraOff(peerId, true);
        };
        videoTrack.onunmute = () => {
          if (!isRemoteScreenSharing(peerId)) setTileCameraOff(peerId, false);
        };
      }
    };

    // Trickle ICE: send each candidate to the peer through the signaling server.
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('ice-candidate', { to: peerId, candidate: event.candidate });
      }
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      console.log('[webrtc] ICE ' + peerName(peerId) + ': ' + state);
      if (state === 'failed' && !entry.iceRestarted) {
        entry.iceRestarted = true;
        try {
          pc.restartIce();
          renegotiate(peerId, entry);
        } catch (_) {
          /* ignore */
        }
      }
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log('[webrtc] PC ' + peerName(peerId) + ': ' + state);
      if (state === 'failed' || state === 'closed') closePeer(peerId);
    };

    // The answerer receives the offerer's data channel here.
    pc.ondatachannel = (event) => attachDataChannel(peerId, event.channel);

    return pc;
  }

  function isRemoteScreenSharing(peerId) {
    return Boolean(document.getElementById('tile-screen-' + peerId));
  }

  function attachDataChannel(peerId, channel) {
    const entry = peers.get(peerId);
    if (!entry) return;
    entry.dataChannel = channel;
    channel.binaryType = 'arraybuffer';
    channel.onopen = () => console.log('[dc] open with', peerName(peerId));
    channel.onclose = () => console.log('[dc] closed with', peerName(peerId));
    channel.onerror = (event) => console.warn('[dc] error with', peerName(peerId), event && event.message);
    channel.onmessage = (event) => {
      if (window.FileTransfer) window.FileTransfer.handleIncoming(peerId, event.data);
    };
  }

  /** Create the file-transfer data channel if we are the offerer. */
  function ensureDataChannel(peerId) {
    const entry = peers.get(peerId);
    if (!entry) return null;
    if (entry.dataChannel) return entry.dataChannel;

    const channel = entry.pc.createDataChannel('files', { ordered: true });
    attachDataChannel(peerId, channel);
    return channel;
  }

  async function flushCandidates(entry) {
    const queued = entry.pendingCandidates;
    entry.pendingCandidates = [];
    for (const candidate of queued) {
      try {
        await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn('[ice] addIceCandidate failed:', err.message);
      }
    }
  }

  async function makeOffer(peerId, name) {
    const pc = createPeerConnection(peerId, name);
    ensureDataChannel(peerId);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (socket) socket.emit('offer', { to: peerId, sdp: pc.localDescription });
    } catch (err) {
      console.error('[webrtc] makeOffer failed:', err);
    }
  }

  async function handleOffer({ from, sdp, fromUser }) {
    if (!sdp) return;
    const name = (fromUser && fromUser.name) || peerName(from);
    const pc = createPeerConnection(from, name);
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await flushCandidates(peers.get(from));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      if (socket) socket.emit('answer', { to: from, sdp: pc.localDescription });
    } catch (err) {
      console.error('[webrtc] handleOffer failed:', err);
    }
  }

  async function handleAnswer({ from, sdp }) {
    const entry = peers.get(from);
    if (!entry || !sdp) return;
    try {
      await entry.pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await flushCandidates(entry);
    } catch (err) {
      console.error('[webrtc] handleAnswer failed:', err);
    }
  }

  async function handleIceCandidate({ from, candidate }) {
    const entry = peers.get(from);
    if (!entry || !candidate) return;
    if (!entry.pc.remoteDescription) {
      entry.pendingCandidates.push(candidate);
      return;
    }
    try {
      await entry.pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.warn('[ice] addIceCandidate failed:', err.message);
    }
  }

  async function renegotiate(peerId, entry) {
    try {
      const offer = await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      if (socket) socket.emit('offer', { to: peerId, sdp: entry.pc.localDescription });
    } catch (err) {
      console.warn('[webrtc] renegotiation failed:', err.message);
    }
  }

  function closePeer(peerId) {
    const entry = peers.get(peerId);
    if (entry) {
      try {
        if (entry.dataChannel) entry.dataChannel.close();
      } catch (_) {
        /* ignore */
      }
      try {
        entry.pc.ontrack = null;
        entry.pc.onicecandidate = null;
        entry.pc.ondatachannel = null;
        entry.pc.oniceconnectionstatechange = null;
        entry.pc.onconnectionstatechange = null;
        entry.pc.close();
      } catch (_) {
        /* ignore */
      }
      peers.delete(peerId);
    }
    peerNames.delete(peerId);
    removeTile(peerId);
    removeTile('screen-' + peerId);
  }

  function closeAllPeers() {
    Array.from(peers.keys()).forEach(closePeer);
  }

  /* --------------------------- Screen sharing ------------------------- */

  async function startScreenShare() {
    if (isScreenSharing) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      toast('Screen sharing is not supported in this browser.', 'error');
      return;
    }

    try {
      screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 15, max: 30 } },
        audio: false
      });
      const screenTrack = screenStream.getVideoTracks()[0];
      if (!screenTrack) throw new Error('No screen track was provided.');

      isScreenSharing = true;

      // Replace the outgoing camera track with the screen track on every peer.
      // replaceTrack() does NOT require renegotiation. If the peer has no video
      // sender yet (e.g. camera was off), add the track and renegotiate.
      for (const [peerId, entry] of peers) {
        const sender = entry.pc.getSenders().find((s) => s.track && s.track.kind === 'video');
        if (sender) {
          try {
            await sender.replaceTrack(screenTrack);
          } catch (err) {
            console.warn('[screen] replaceTrack failed:', err.message);
          }
        } else {
          entry.pc.addTrack(screenTrack, screenStream);
          await renegotiate(peerId, entry);
        }
      }

      // Show the presenter's screen in its own tile (camera tile stays as-is).
      createTile({ id: 'screen-local', label: 'Your screen (presenting)', muted: true, isScreen: true });
      attachStream('screen-local', screenStream);
      setTileCameraOff('screen-local', false);

      $('btn-screen').classList.add('active-share');
      $('btn-screen').setAttribute('aria-pressed', 'true');
      $('screen-share-banner').classList.remove('hidden');
      if (socket) socket.emit('screen-share-started');

      // Stopping via the browser's own "Stop sharing" bar must restore the camera.
      screenTrack.onended = () => stopScreenShare();
      toast('Screen sharing started.');
    } catch (err) {
      isScreenSharing = false;
      console.warn('[screen] start failed:', err.name || err.message);
      if (err.name !== 'NotAllowedError' && err.name !== 'AbortError') {
        toast('Could not start screen sharing: ' + (err.message || 'unknown error'), 'error');
      }
    }
  }

  async function stopScreenShare() {
    if (!isScreenSharing) return;
    isScreenSharing = false;

    if (screenStream) {
      screenStream.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      screenStream = null;
    }

    const cameraTrack = getCameraTrack();
    for (const [, entry] of peers) {
      const sender = entry.pc.getSenders().find((s) => s.track && s.track.kind === 'video');
      if (sender) {
        try {
          await sender.replaceTrack(cameraTrack || null);
        } catch (err) {
          console.warn('[screen] restore camera failed:', err.message);
        }
      }
    }

    removeTile('screen-local');
    $('btn-screen').classList.remove('active-share');
    $('btn-screen').setAttribute('aria-pressed', 'false');
    $('screen-share-banner').classList.add('hidden');
    setTileCameraOff('local', !(cameraTrack && videoEnabled));
    if (socket) {
      socket.emit('screen-share-stopped');
      socket.emit('media-state', { audio: audioEnabled, video: videoEnabled });
    }
    toast('Screen sharing stopped.');
  }

  /* ----------------------------- Controls ----------------------------- */

  $('btn-mic').addEventListener('click', () => {
    if (!localStream) return;
    if (!localStream.getAudioTracks().length) {
      toast('No microphone is available.', 'warn');
      return;
    }
    audioEnabled = !audioEnabled;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = audioEnabled;
    });
    $('btn-mic').classList.toggle('off', !audioEnabled);
    $('btn-mic').setAttribute('aria-pressed', String(audioEnabled));
    $('btn-mic').title = audioEnabled ? 'Mute microphone' : 'Unmute microphone';
    setTileMutedIndicator('local', !audioEnabled);
    if (socket) socket.emit('media-state', { audio: audioEnabled, video: videoEnabled });
  });

  $('btn-cam').addEventListener('click', async () => {
    if (!localStream) return;

    // Audio-only join: try to acquire a camera on demand.
    if (!localStream.getVideoTracks().length) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true });
        const newTrack = camStream.getVideoTracks()[0];
        localStream.addTrack(newTrack);

        if (!isScreenSharing) {
          for (const [peerId, entry] of peers) {
            const sender = entry.pc.getSenders().find((s) => s.track && s.track.kind === 'video');
            if (sender) await sender.replaceTrack(newTrack);
            else {
              entry.pc.addTrack(newTrack, localStream);
              await renegotiate(peerId, entry);
            }
          }
        }

        videoEnabled = true;
        attachStream('local', localStream);
        setTileCameraOff('local', false);
        $('btn-cam').classList.remove('off');
        $('btn-cam').setAttribute('aria-pressed', 'true');
        if (socket) socket.emit('media-state', { audio: audioEnabled, video: videoEnabled });
      } catch (err) {
        toast('Could not access the camera: ' + (err.name || err.message), 'error');
      }
      return;
    }

    videoEnabled = !videoEnabled;
    localStream.getVideoTracks().forEach((track) => {
      track.enabled = videoEnabled;
    });
    $('btn-cam').classList.toggle('off', !videoEnabled);
    $('btn-cam').setAttribute('aria-pressed', String(videoEnabled));
    $('btn-cam').title = videoEnabled ? 'Turn off camera' : 'Turn on camera';
    setTileCameraOff('local', !videoEnabled);
    if (socket) socket.emit('media-state', { audio: audioEnabled, video: videoEnabled });
  });

  $('btn-screen').addEventListener('click', () => {
    if (isScreenSharing) stopScreenShare();
    else startScreenShare();
  });
  $('stop-share-banner-btn').addEventListener('click', () => stopScreenShare());

  $('btn-whiteboard').addEventListener('click', () => {
    showPanel('board');
    $('btn-whiteboard').classList.toggle('active-share');
  });
  $('btn-chat').addEventListener('click', () => showPanel('chat'));

  $('btn-file').addEventListener('click', () => $('file-input').click());
  $('btn-file-secondary').addEventListener('click', () => $('file-input').click());
  $('file-input').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!window.FileTransfer) {
      toast('File transfer module is not ready yet.', 'error');
      return;
    }
    try {
      await window.FileTransfer.sendFile(file);
    } catch (err) {
      toast('File send failed: ' + (err.message || err), 'error');
    }
    event.target.value = '';
  });

  $('copy-room-btn').addEventListener('click', async () => {
    const link = window.location.origin + '/room.html?id=' + encodeURIComponent(roomId);
    try {
      await navigator.clipboard.writeText(link);
      toast('Invite link copied.');
    } catch (_) {
      window.prompt('Copy the invite link:', link);
    }
  });

  /* ------------------------------- Chat ------------------------------- */

  $('chat-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('chat-input');
    const text = input.value.trim();
    if (!text || !socket) return;
    socket.emit('chat-message', { text });
    input.value = '';
  });

  /* --------------------------- Leave cleanup -------------------------- */

  function cleanupAndLeave() {
    if (leaving) return;
    leaving = true;
    try {
      if (socket) {
        socket.emit('leave-room');
        socket.disconnect();
      }
    } catch (_) {
      /* ignore */
    }
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
      screenStream = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    closeAllPeers();
  }

  $('btn-leave').addEventListener('click', () => {
    cleanupAndLeave();
    window.location.href = '/index.html';
  });
  window.addEventListener('beforeunload', cleanupAndLeave);

  /* --------------------------- Socket wiring -------------------------- */

  function bindWhiteboard() {
    if (window.Whiteboard && window.Whiteboard.bindSocket()) return;
    // whiteboard.js may still be loading; retry briefly.
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (window.Whiteboard && window.Whiteboard.bindSocket()) clearInterval(timer);
      else if (tries > 40) clearInterval(timer);
    }, 250);
  }

  async function init() {
    setStatus('Connecting...', 'connecting');

    // Validate room access before requesting media/permissions.
    try {
      const res = await fetch('/api/rooms/' + encodeURIComponent(roomId), {
        headers: { Authorization: 'Bearer ' + token }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast(data.error || 'Room not available. Redirecting...', 'error');
        setTimeout(() => window.location.replace('/index.html'), 1500);
        return;
      }
    } catch (err) {
      console.warn('[room] validation failed:', err.message);
    }

    await fetchIceConfig();
    await getLocalMedia();

    socket = io({ auth: { token } });
    window.AppSocket = socket;
    bindWhiteboard();

    socket.on('connect', () => {
      setStatus('Connected', 'connected');
      socket.emit('join-room', { roomId });
      // Let peers know our initial mic/camera state (e.g. audio-only join).
      setTimeout(() => {
        if (socket && socket.connected) {
          socket.emit('media-state', { audio: audioEnabled, video: videoEnabled });
        }
      }, 800);
    });

    socket.on('connect_error', (err) => {
      console.error('[socket] connect_error:', err.message);
      setStatus('Auth error', 'error');
      toast('Connection failed: ' + (err.message || 'authentication error'), 'error');
      if (/token|auth/i.test(err.message || '')) {
        setTimeout(() => {
          localStorage.removeItem('ca_token');
          window.location.href = '/index.html';
        }, 1200);
      }
    });

    socket.on('room-full', ({ message }) => {
      toast(message || 'Room is full.', 'error');
      setStatus('Room full', 'error');
      setTimeout(() => window.location.replace('/index.html'), 2000);
    });

    socket.on('room-not-found', ({ message }) => {
      toast(message || 'Room does not exist.', 'error');
      setTimeout(() => window.location.replace('/index.html'), 1500);
    });

    socket.on('error-message', ({ message }) => toast(message || 'An error occurred.', 'error'));

    // Existing peers: the newcomer creates an offer to each one.
    socket.on('room-users', async ({ users }) => {
      for (const peer of users || []) {
        peerNames.set(peer.socketId, peer.name);
        await makeOffer(peer.socketId, peer.name);
      }
      if (!users || users.length === 0) {
        addChatMessage({ system: true, text: 'You are the first one here. Share the invite link to bring others in.' });
      }
    });

    // An existing peer is told about the newcomer; it waits for the offer.
    socket.on('user-joined', ({ socketId, user: joinedUser }) => {
      const name = (joinedUser && joinedUser.name) || 'Participant';
      peerNames.set(socketId, name);
      createTile({ id: socketId, label: name, muted: false, mirror: false });
      setTileCameraOff(socketId, false);
      addChatMessage({ system: true, text: name + ' joined the room.' });
      toast(name + ' joined.');
      // Tell the newcomer about our current media state.
      socket.emit('media-state', { audio: audioEnabled, video: videoEnabled });
    });

    socket.on('user-left', ({ socketId, name }) => {
      const displayName = name || peerName(socketId);
      closePeer(socketId);
      addChatMessage({ system: true, text: displayName + ' left the room.' });
    });

    // WebRTC signaling relay.
    socket.on('offer', handleOffer);
    socket.on('answer', handleAnswer);
    socket.on('ice-candidate', handleIceCandidate);

    // Remote mic/camera indicators. While a peer is screen sharing, the main
    // tile stays a placeholder (their dedicated screen tile shows the content).
    socket.on('media-state', ({ from, audio, video }) => {
      setTileMutedIndicator(from, !audio);
      if (!isRemoteScreenSharing(from)) setTileCameraOff(from, !video);
    });

    // Screen sharing UI: give the presenter's stream its own tile and show the
    // camera tile as a placeholder while screen sharing replaces the track.
    socket.on('screen-share-started', ({ from }) => {
      const name = peerName(from);
      createTile({ id: 'screen-' + from, label: name + ' (screen)', muted: true, isScreen: true });
      const entry = peers.get(from);
      if (entry) attachStream('screen-' + from, entry.remoteStream);
      setTileCameraOff(from, true);
      addChatMessage({ system: true, text: name + ' started screen sharing.' });
      toast(name + ' is sharing their screen.');
    });

    socket.on('screen-share-stopped', ({ from }) => {
      const name = peerName(from);
      removeTile('screen-' + from);
      const entry = peers.get(from);
      const track = entry && entry.remoteStream.getVideoTracks()[0];
      setTileCameraOff(from, !track || track.muted || !track.enabled);
      addChatMessage({ system: true, text: name + ' stopped screen sharing.' });
    });

    // Chat messages are broadcast to the whole room (including the sender).
    socket.on('chat-message', (msg) => {
      const mine = msg.senderId === user.id;
      addChatMessage({ sender: mine ? 'You' : msg.senderName, text: msg.text, me: mine });
    });

    // File metadata (bytes arrive over RTCDataChannel or the file-chunk fallback).
    socket.on('file-meta', (meta) => {
      if (window.FileTransfer) window.FileTransfer.noteIncomingMeta(meta);
      addChatMessage({ system: true, text: meta.senderName + ' is sending a file: ' + meta.name });
      showPanel('files');
    });

    socket.on('file-chunk', (payload) => {
      if (window.FileTransfer) window.FileTransfer.handleSocketChunk(payload);
    });

    socket.on('disconnect', (reason) => {
      if (leaving) return;
      // Drop peer connections/tiles so a reconnection (Socket.io retries
      // automatically) rebuilds a clean mesh via room-users -> offers.
      closeAllPeers();
      setStatus('Disconnected', 'error');
      if (reason !== 'io client disconnect') {
        toast('Disconnected: ' + reason, 'warn');
      }
    });
  }

  /* --------------------- Expose API for other modules ----------------- */

  window.App = {
    getPeers: () => peers,
    getSocket: () => socket,
    getUser: () => user,
    getRoomId: () => roomId,
    ensureDataChannel,
    peerName
  };

  init().catch((err) => {
    console.error('[init] failed:', err);
    toast('Failed to start: ' + (err.message || err), 'error');
    setStatus('Error', 'error');
  });
})();
