/**
 * Room UI helpers: video tiles, toasts, connection status, chat, file list and
 * side-panel switching. Exposes a small `window.UI` API used by the other modules.
 */
(() => {
  const $ = (id) => document.getElementById(id);
  const videoGrid = $('video-grid');
  const chatMessages = $('chat-messages');
  const fileList = $('file-list');

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    return (
      String(name || '?')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('') || '?'
    );
  }

  function toast(message, type, ms) {
    const wrap = $('toast-wrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type === 'error' ? 'error' : type === 'warn' ? 'warn' : '');
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 200);
    }, ms || 3200);
  }

  function setStatus(text, mode) {
    const el = $('connection-status');
    if (!el) return;
    el.textContent = text;
    el.className = 'status-pill status-' + (mode || 'connecting');
  }

  function updateLayout() {
    if (!videoGrid) return;
    const visibleTiles = videoGrid.querySelectorAll('.video-tile:not(.hidden)');
    const regularTiles = videoGrid.querySelectorAll('.video-tile:not(.screen-tile):not(.hidden)');

    const countEl = $('participant-count');
    if (countEl) {
      countEl.textContent = regularTiles.length + ' participant' + (regularTiles.length === 1 ? '' : 's');
    }

    const size = Math.min(Math.max(visibleTiles.length, 1), 6);
    videoGrid.className = 'video-grid grid-' + size;
  }

  function createTile(opts) {
    const { id, label, muted, mirror, isScreen, hidden } = opts;
    const tileId = 'tile-' + id;
    let tile = document.getElementById(tileId);

    if (tile) {
      // Update an existing tile (e.g. name became available later).
      const nameEl = tile.querySelector('.tile-name');
      if (nameEl && label) nameEl.textContent = label;
      return tile;
    }

    tile = document.createElement('div');
    tile.className = 'video-tile' + (isScreen ? ' screen-tile' : '') + (hidden ? ' hidden' : '');
    tile.id = tileId;
    tile.dataset.peerId = id;

    const video = document.createElement('video');
    video.id = 'video-' + id;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.muted = Boolean(muted);
    if (mirror) video.classList.add('mirror');

    const placeholder = document.createElement('div');
    placeholder.className = 'video-placeholder';
    placeholder.id = 'placeholder-' + id;
    placeholder.innerHTML =
      '<div class="avatar">' + escapeHtml(initials(label)) + '</div>' +
      '<div class="audio-only-indicator">Camera off</div>';

    const labelEl = document.createElement('div');
    labelEl.className = 'tile-label';
    labelEl.innerHTML =
      '<span class="tile-name"></span>' +
      '<span class="muted-icon hidden" id="mic-indicator-' + escapeHtml(id) + '" title="Muted">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M9 9v1.5a3 3 0 0 0 4.8 2.4M15 10.5V5.5a3 3 0 0 0-5.4-1.8M4 4l16 16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '</span>';
    labelEl.querySelector('.tile-name').textContent = label || 'Participant';

    tile.appendChild(video);
    tile.appendChild(placeholder);
    tile.appendChild(labelEl);

    if (isScreen) {
      const badges = document.createElement('div');
      badges.className = 'tile-badges';
      badges.innerHTML = '<span class="tile-badge">SCREEN</span>';
      tile.appendChild(badges);
    }

    video.addEventListener('loadedmetadata', () => {
      placeholder.style.display = 'none';
    });

    videoGrid.appendChild(tile);
    updateLayout();
    return tile;
  }

  function removeTile(id) {
    const tile = document.getElementById('tile-' + id);
    if (tile) tile.remove();
    updateLayout();
  }

  function getVideoEl(id) {
    return document.getElementById('video-' + id);
  }

  function attachStream(id, stream) {
    const video = getVideoEl(id);
    if (!video) return;
    if (video.srcObject !== stream) video.srcObject = stream;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function setTileLabel(id, label) {
    const tile = document.getElementById('tile-' + id);
    if (!tile) return;
    const nameEl = tile.querySelector('.tile-name');
    if (nameEl) nameEl.textContent = label;
  }

  function setTileMutedIndicator(id, muted) {
    const el = document.getElementById('mic-indicator-' + id);
    if (el) el.classList.toggle('hidden', !muted);
  }

  function setTileCameraOff(id, off) {
    const placeholder = document.getElementById('placeholder-' + id);
    const video = document.getElementById('video-' + id);
    if (placeholder) placeholder.style.display = off ? 'flex' : 'none';
    if (video) video.style.visibility = off ? 'hidden' : 'visible';
  }

  function addChatMessage(msg) {
    if (!chatMessages) return;
    const item = document.createElement('div');

    if (msg.system) {
      item.className = 'chat-system';
      item.textContent = msg.text;
    } else {
      item.className = 'chat-msg' + (msg.me ? ' me' : '');
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const meta = document.createElement('div');
      meta.className = 'chat-meta';
      meta.textContent = (msg.sender || 'Someone') + ' · ' + time;

      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble';
      bubble.textContent = msg.text;

      item.appendChild(meta);
      item.appendChild(bubble);
    }

    chatMessages.appendChild(item);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function formatSize(bytes) {
    const size = Number(bytes) || 0;
    if (size >= 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + ' MB';
    if (size >= 1024) return Math.round(size / 1024) + ' KB';
    return size + ' B';
  }

  function addFileItem(info) {
    if (!fileList) return null;
    const li = document.createElement('li');
    li.className = 'file-item';

    const left = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = info.name || 'file';
    const meta = document.createElement('div');
    meta.className = 'file-meta';
    meta.textContent = (info.from || 'Someone') + ' · ' + formatSize(info.size);
    left.appendChild(name);
    left.appendChild(meta);
    li.appendChild(left);

    if (info.url) {
      const link = document.createElement('a');
      link.className = 'file-link';
      link.href = info.url;
      link.download = info.name || 'download';
      link.textContent = 'Download';
      li.appendChild(link);
    } else {
      const status = document.createElement('span');
      status.className = 'muted small';
      status.textContent = info.status || 'Receiving...';
      li.appendChild(status);
    }

    fileList.prepend(li);
    return li;
  }

  function setFileProgress(show, label, pct) {
    const wrap = $('file-progress');
    if (!wrap) return;
    wrap.classList.toggle('hidden', !show);
    if (typeof label === 'string') $('file-progress-label').textContent = label;
    if (typeof pct === 'number') {
      $('file-progress-bar').style.width = Math.min(100, Math.max(0, pct)) + '%';
    }
  }

  function showPanel(name) {
    document.querySelectorAll('.panel-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.panel === name);
    });
    ['chat', 'files', 'board'].forEach((panel) => {
      const el = $('panel-' + panel);
      if (el) el.classList.toggle('hidden', panel !== name);
    });
  }

  document.querySelectorAll('.panel-tab').forEach((tab) => {
    tab.addEventListener('click', () => showPanel(tab.dataset.panel));
  });

  window.UI = {
    $,
    toast,
    setStatus,
    updateLayout,
    createTile,
    removeTile,
    getVideoEl,
    attachStream,
    setTileLabel,
    setTileMutedIndicator,
    setTileCameraOff,
    addChatMessage,
    addFileItem,
    setFileProgress,
    showPanel,
    escapeHtml
  };
})();
