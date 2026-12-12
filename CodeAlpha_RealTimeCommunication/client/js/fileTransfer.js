/**
 * Encrypted, chunked file sharing.
 *
 * PRIMARY PATH: each chunk is AES-GCM encrypted with the Web Crypto API and sent
 * over a per-peer RTCDataChannel (which is itself DTLS-encrypted).
 * FALLBACK PATH: if a peer's data channel is not open yet, encrypted chunks are
 * relayed through the authenticated Socket.io connection (`file-chunk` event).
 *
 * WIRE FORMAT (per chunk, binary):
 *   [ transferId : uint32 BE ][ seq : uint32 BE ][ iv : 12 bytes ][ AES-GCM ciphertext ]
 *
 * Chunks are kept at 16 KiB so every message stays well under browser data
 * channel message limits, and each chunk carries its own IV.
 */
(() => {
  const UI = window.UI;
  const CHUNK_SIZE = 16 * 1024;
  const HEADER_SIZE = 8 + 12; // transferId + seq + iv
  const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB demo limit
  const BUFFER_HIGH = 1024 * 1024;
  const BUFFER_LOW = 256 * 1024;

  let cachedKey = null;
  let cachedKeyRoom = null;

  // transferId -> { meta, frames: Map<seq, ArrayBuffer>, finalizing }
  const incoming = new Map();

  /* ----------------------------- crypto -------------------------------- */

  async function getKey() {
    const roomId = (window.App && window.App.getRoomId && window.App.getRoomId()) || 'default-room';
    if (cachedKey && cachedKeyRoom === roomId) return cachedKey;

    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Web Crypto is unavailable. Use HTTPS or http://localhost.');
    }

    // Room-scoped key. The RTCDataChannel is already DTLS-encrypted; this layer
    // is defense-in-depth. See README security notes for the limitations.
    const material = new TextEncoder().encode('CodeAlpha-RTC-AES-GCM:' + roomId);
    const digest = await crypto.subtle.digest('SHA-256', material);
    cachedKey = await crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    cachedKeyRoom = roomId;
    return cachedKey;
  }

  function newTransferId() {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] || 1;
  }

  async function encryptFrame(key, transferId, seq, plainBuffer) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBuffer);

    const frame = new Uint8Array(HEADER_SIZE + cipher.byteLength);
    const view = new DataView(frame.buffer);
    view.setUint32(0, transferId >>> 0, false);
    view.setUint32(4, seq >>> 0, false);
    frame.set(iv, 8);
    frame.set(new Uint8Array(cipher), HEADER_SIZE);
    return frame.buffer;
  }

  async function decryptFrame(key, frameBuffer) {
    const view = new DataView(frameBuffer);
    const transferId = view.getUint32(0, false);
    const seq = view.getUint32(4, false);
    const iv = new Uint8Array(frameBuffer, 8, 12);
    const cipher = new Uint8Array(frameBuffer, HEADER_SIZE);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
    return { transferId, seq, plain: new Uint8Array(plain) };
  }

  /* --------------------------- base64 helpers -------------------------- */

  function arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    }
    return btoa(binary);
  }

  function base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  /* --------------------------- flow control ---------------------------- */

  function waitForBuffer(channel) {
    return new Promise((resolve) => {
      if (!channel || channel.readyState !== 'open' || channel.bufferedAmount < BUFFER_HIGH) {
        return resolve();
      }

      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        channel.removeEventListener('bufferedamountlow', finish);
        clearInterval(timer);
        resolve();
      };

      const timer = setInterval(() => {
        if (channel.readyState !== 'open' || channel.bufferedAmount < BUFFER_HIGH) finish();
      }, 100);

      channel.bufferedAmountLowThreshold = BUFFER_LOW;
      channel.addEventListener('bufferedamountlow', finish);
    });
  }

  function waitForChannel(entry, timeoutMs) {
    return new Promise((resolve) => {
      if (!entry) return resolve(null);
      const start = Date.now();

      const check = () => {
        if (entry.dataChannel && entry.dataChannel.readyState === 'open') {
          return resolve(entry.dataChannel);
        }
        if (Date.now() - start > timeoutMs) return resolve(null);
        return setTimeout(check, 150);
      };
      check();
    });
  }

  /* ------------------------------ sending ------------------------------ */

  async function sendFile(file) {
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      UI.toast('File is too large (max 100 MB).', 'error');
      return;
    }

    const socket = window.AppSocket;
    if (!socket || !window.App || !window.App.getPeers) {
      UI.toast('Not connected yet.', 'error');
      return;
    }
    const peersMap = window.App.getPeers();

    const key = await getKey();
    const transferId = newTransferId();
    const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

    // Announce metadata to the room (also used by socket-fallback receivers).
    socket.emit('file-meta', {
      id: transferId,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      chunkSize: CHUNK_SIZE,
      totalChunks
    });

    // Local copy with a download link.
    UI.addFileItem({
      name: file.name,
      size: file.size,
      from: 'You',
      url: URL.createObjectURL(file)
    });

    const peerIds = Array.from(peersMap.keys());
    if (peerIds.length === 0) {
      UI.toast('No other participants yet - file is available locally.', 'warn');
      return;
    }

    // Resolve each peer's transport once (in parallel). Data channel if open,
    // otherwise the socket relay fallback will be used for that peer.
    const routes = await Promise.all(
      peerIds.map(async (peerId) => ({
        id: peerId,
        channel: await waitForChannel(peersMap.get(peerId), 6000)
      }))
    );

    UI.showPanel('files');
    UI.setFileProgress(true, 'Sending ' + file.name + '... 0%', 0);

    for (let seq = 0; seq < totalChunks; seq += 1) {
      const start = seq * CHUNK_SIZE;
      const end = Math.min(file.size, start + CHUNK_SIZE);
      const plain = await file.slice(start, end).arrayBuffer();
      const frame = await encryptFrame(key, transferId, seq, plain);
      const encoded = routes.some((route) => !route.channel || route.channel.readyState !== 'open')
        ? arrayBufferToBase64(frame)
        : null;

      for (const route of routes) {
        // Skip peers that have since left.
        if (!peersMap.has(route.id)) continue;

        if (route.channel && route.channel.readyState === 'open') {
          await waitForBuffer(route.channel);
          try {
            route.channel.send(frame);
          } catch (err) {
            // Fall back to the socket relay for this and later chunks.
            console.warn('[file] data channel send failed, using socket relay:', err.message);
            route.channel = null;
          }
        }

        if (!route.channel || route.channel.readyState !== 'open') {
          const b64 = encoded || arrayBufferToBase64(frame);
          socket.emit('file-chunk', { to: route.id, id: transferId, seq, chunk: b64 });
        }
      }

      const pct = Math.min(100, Math.round(((seq + 1) / totalChunks) * 100));
      UI.setFileProgress(true, 'Sending ' + file.name + '... ' + pct + '%', pct);

      // Yield so the UI stays responsive.
      if (seq % 8 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    }

    setTimeout(() => UI.setFileProgress(false), 800);
    UI.toast('Sent ' + file.name + '.');
  }

  /* ----------------------------- receiving ----------------------------- */

  function getOrCreateIncoming(transferId) {
    if (!incoming.has(transferId)) {
      incoming.set(transferId, { meta: null, frames: new Map(), finalizing: false });
    }
    return incoming.get(transferId);
  }

  /** Called from the socket `file-meta` handler. */
  function noteIncomingMeta(meta) {
    if (!meta) return;
    const transferId = meta.id >>> 0;
    if (!transferId) return;

    const entry = getOrCreateIncoming(transferId);
    entry.meta = {
      name: meta.name || 'file',
      size: Number(meta.size) || 0,
      mime: meta.mime || 'application/octet-stream',
      senderName: meta.senderName || 'Participant',
      totalChunks: Math.max(1, Number(meta.totalChunks) || 1)
    };
    maybeFinalize(transferId, entry);
  }

  /** Called from the RTCDataChannel onmessage handler. */
  async function handleIncoming(peerId, data) {
    try {
      let buffer = data;
      if (data instanceof Blob) buffer = await data.arrayBuffer();
      if (!(buffer instanceof ArrayBuffer)) return;
      storeFrame(buffer);
    } catch (err) {
      console.warn('[file] incoming chunk failed:', err.message);
    }
  }

  /** Called from the socket `file-chunk` fallback handler. */
  function handleSocketChunk(payload) {
    if (!payload || typeof payload.chunk !== 'string') return;
    try {
      storeFrame(base64ToArrayBuffer(payload.chunk));
    } catch (err) {
      console.warn('[file] socket chunk decode failed:', err.message);
    }
  }

  function storeFrame(buffer) {
    if (buffer.byteLength < HEADER_SIZE) return;
    const view = new DataView(buffer);
    const transferId = view.getUint32(0, false);
    const seq = view.getUint32(4, false);

    const entry = getOrCreateIncoming(transferId);
    if (!entry.frames.has(seq)) entry.frames.set(seq, buffer);

    if (entry.meta) {
      const pct = Math.min(100, Math.round((entry.frames.size / entry.meta.totalChunks) * 100));
      UI.setFileProgress(true, 'Receiving ' + entry.meta.name + '... ' + pct + '%', pct);
    }

    maybeFinalize(transferId, entry);
  }

  async function maybeFinalize(transferId, entry) {
    if (!entry.meta || entry.finalizing) return;
    if (entry.frames.size < entry.meta.totalChunks) return;

    entry.finalizing = true;
    try {
      const key = await getKey();
      const ordered = Array.from(entry.frames.entries())
        .sort((a, b) => a[0] - b[0])
        .map((pair) => pair[1]);

      const parts = [];
      for (const frame of ordered) {
        const { plain } = await decryptFrame(key, frame);
        parts.push(plain);
      }

      const blob = new Blob(parts, { type: entry.meta.mime });
      const url = URL.createObjectURL(blob);

      UI.addFileItem({
        name: entry.meta.name,
        size: blob.size,
        from: entry.meta.senderName,
        url
      });
      UI.addChatMessage({
        system: true,
        text: entry.meta.senderName + ' shared ' + entry.meta.name + '.'
      });
      UI.setFileProgress(false);
    } catch (err) {
      console.error('[file] decryption failed:', err);
      UI.toast('Could not decrypt ' + (entry.meta.name || 'file') + '.', 'error');
    } finally {
      incoming.delete(transferId);
    }
  }

  window.FileTransfer = {
    sendFile,
    handleIncoming,
    noteIncomingMeta,
    handleSocketChunk
  };
})();
