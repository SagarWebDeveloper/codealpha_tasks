/**
 * Authentication + lobby logic for index.html.
 * - register / login through the REST API
 * - stores the JWT + user in localStorage (demo only; see README security notes)
 * - creates rooms and validates join codes before navigating to room.html
 */
(() => {
  const TOKEN_KEY = 'ca_token';
  const USER_KEY = 'ca_user';
  const $ = (id) => document.getElementById(id);

  const loginForm = $('login-form');
  const registerForm = $('register-form');
  const loginError = $('login-error');
  const registerError = $('register-error');
  const lobby = $('lobby');
  const lobbyError = $('lobby-error');
  const userNameEl = $('user-name');
  const authLayout = document.querySelector('.auth-layout');
  const siteHeader = document.querySelector('.site-header');
  const roomInput = $('room-id-input');

  const getToken = () => localStorage.getItem(TOKEN_KEY);
  function getUser() {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    } catch (_) {
      return null;
    }
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + getToken()
  });

  async function api(url, options = {}) {
    const res = await fetch(url, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Request failed (' + res.status + ')');
    return data;
  }

  function showLobby() {
    const user = getUser();
    if (!user) return showAuth();
    userNameEl.textContent = user.name || 'there';
    lobby.classList.remove('hidden');
    if (authLayout) authLayout.style.display = 'none';
    if (siteHeader) siteHeader.style.display = 'none';

    // Prefill a room code if the page was opened with ?room= or ?id=.
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room') || params.get('id');
    if (room && roomInput) roomInput.value = room;
  }

  function showAuth() {
    lobby.classList.add('hidden');
    if (authLayout) authLayout.style.display = '';
    if (siteHeader) siteHeader.style.display = '';
  }

  function goToRoom(roomId) {
    window.location.href = '/room.html?id=' + encodeURIComponent(roomId);
  }

  // ----------------------------- Tabs ----------------------------------
  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const target = tab.dataset.tab;
      loginForm.classList.toggle('hidden', target !== 'login');
      registerForm.classList.toggle('hidden', target !== 'register');
      loginError.textContent = '';
      registerError.textContent = '';
    });
  });

  // --------------------------- Boot / auto-login -----------------------
  (async function boot() {
    if (!getToken()) return;
    try {
      const data = await api('/api/auth/me', { headers: authHeaders() });
      setSession(getToken(), data.user);
      showLobby();
    } catch (_) {
      clearSession();
      showAuth();
    }
  })();

  // ----------------------------- Login --------------------------------
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    loginError.textContent = '';
    const button = $('login-btn');
    button.disabled = true;
    try {
      const form = new FormData(loginForm);
      const data = await api('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') })
      });
      setSession(data.token, data.user);
      showLobby();
    } catch (err) {
      loginError.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  });

  // ---------------------------- Register ------------------------------
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    registerError.textContent = '';
    const button = $('register-btn');
    button.disabled = true;
    try {
      const form = new FormData(registerForm);
      const data = await api('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          password: form.get('password')
        })
      });
      setSession(data.token, data.user);
      showLobby();
    } catch (err) {
      registerError.textContent = err.message;
    } finally {
      button.disabled = false;
    }
  });

  // ---------------------------- Logout --------------------------------
  $('logout-btn').addEventListener('click', () => {
    clearSession();
    showAuth();
  });

  // -------------------------- Create room -----------------------------
  $('create-room-btn').addEventListener('click', async () => {
    lobbyError.textContent = '';
    const button = $('create-room-btn');
    button.disabled = true;
    try {
      const data = await api('/api/rooms', { method: 'POST', headers: authHeaders() });
      const link = window.location.origin + '/room.html?id=' + encodeURIComponent(data.roomId);
      $('invite-link').value = link;
      $('created-room').classList.remove('hidden');
      $('enter-created-room-btn').onclick = () => goToRoom(data.roomId);
    } catch (err) {
      lobbyError.textContent = err.message;
      if (/token|auth/i.test(err.message)) {
        clearSession();
        showAuth();
      }
    } finally {
      button.disabled = false;
    }
  });

  $('copy-link-btn').addEventListener('click', async () => {
    const input = $('invite-link');
    try {
      await navigator.clipboard.writeText(input.value);
      $('copy-link-btn').textContent = 'Copied!';
      setTimeout(() => ($('copy-link-btn').textContent = 'Copy'), 1500);
    } catch (_) {
      input.select();
      document.execCommand('copy');
    }
  });

  // ---------------------------- Join room -----------------------------
  $('join-room-btn').addEventListener('click', async () => {
    lobbyError.textContent = '';
    const roomId = roomInput.value.trim();
    if (!roomId) {
      lobbyError.textContent = 'Please enter a room code.';
      return;
    }

    const button = $('join-room-btn');
    button.disabled = true;
    try {
      await api('/api/rooms/' + encodeURIComponent(roomId), { headers: authHeaders() });
      goToRoom(roomId);
    } catch (err) {
      lobbyError.textContent = err.message;
      if (/token|auth/i.test(err.message)) {
        clearSession();
        showAuth();
      }
    } finally {
      button.disabled = false;
    }
  });

  // Allow pressing Enter inside the join input.
  roomInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      $('join-room-btn').click();
    }
  });
})();
