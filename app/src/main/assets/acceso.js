const access = (() => {
  const accountKey = 'busetas-accounts';
  const sessionKey = 'busetas-session';
  const form = document.getElementById('access-form');
  const status = document.getElementById('access-status');
  const toggle = document.getElementById('access-toggle');
  const submit = document.getElementById('access-submit');
  const help = document.getElementById('access-help');
  const nameRow = document.getElementById('name-field');
  const roles = [...document.querySelectorAll('input[name="access-role"]')];
  let registering = false;

  function accounts() {
    const stored = JSON.parse(localStorage.getItem(accountKey) || '[]');
    return Array.isArray(stored) ? stored : [];
  }

  function session() {
    try {
      const email = sessionStorage.getItem(sessionKey);
      return email ? accounts().find(account => account.email === email) : null;
    } catch {
      return null;
    }
  }

  function activeRole() {
    return roles.find(input => input.checked).value;
  }

  function render() {
    const admin = activeRole() === 'admin';
    let available = true;
    try {
      available = !admin || !accounts().some(account => account.role === 'admin');
    } catch {
      available = false;
    }
    if (!available) registering = false;
    document.getElementById('access-title').textContent = registering ? 'Crea tu cuenta' : 'Ingresa a tu cuenta';
    nameRow.hidden = !registering;
    form.elements.namedItem('name').required = registering;
    form.elements.namedItem('password').autocomplete = registering ? 'new-password' : 'current-password';
    submit.textContent = registering ? 'Crear cuenta' : 'Ingresar';
    toggle.hidden = !available;
    toggle.textContent = registering ? 'Ya tengo cuenta' : admin ? 'Configurar primer administrador' : 'Registrarme como usuario';
    help.textContent = admin
      ? 'Cuenta administrativa local para gestionar rutas en esta instalación.'
      : 'Tu cuenta y tu historial se guardan en esta instalación.';
  }

  async function derive(password, salt) {
    if (!window.crypto?.subtle) throw new Error('Secure context unavailable');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2', salt: new Uint8Array(salt), iterations: 600000, hash: 'SHA-256'
    }, key, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits)));
  }

  function openSession(account) {
    sessionStorage.setItem(sessionKey, account.email);
    form.reset();
    registering = false;
    render();
    const page = account.role === 'admin' ? '#administracion' : '#inicio';
    history.replaceState(null, '', page);
    openPage();
    document.getElementById('screen').focus();
  }

  for (const role of roles) {
    role.addEventListener('change', () => {
      registering = false;
      status.textContent = '';
      render();
    });
  }
  toggle.addEventListener('click', () => {
    registering = !registering;
    status.textContent = '';
    render();
    form.elements.namedItem(registering ? 'name' : 'email').focus();
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    const email = String(data.get('email')).trim().toLowerCase();
    const password = String(data.get('password'));
    const role = activeRole();
    const creating = registering;
    submit.disabled = toggle.disabled = true;
    roles.forEach(input => { input.disabled = true; });
    status.textContent = creating ? 'Creando cuenta…' : 'Verificando cuenta…';
    try {
      const list = accounts();
      if (creating) {
        const name = String(data.get('name')).trim();
        if (!name) {
          status.textContent = 'Escribe tu nombre.';
          return;
        }
        if (list.some(account => account.email === email)) {
          status.textContent = 'Este correo ya está registrado en esta instalación.';
          return;
        }
        const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
        const hash = await derive(password, salt);
        const latest = accounts();
        if (latest.some(account => account.email === email || (role === 'admin' && account.role === 'admin'))) {
          status.textContent = 'La cuenta ya existe. Ingresa con tus datos.';
          return;
        }
        const created = { name, email, role, salt, hash };
        localStorage.setItem(accountKey, JSON.stringify([...latest, created]));
        openSession(created);
      } else {
        const account = list.find(item => item.email === email && item.role === role);
        if (!account || await derive(password, account.salt) !== account.hash) {
          status.textContent = 'El correo o la contraseña son incorrectos para este tipo de cuenta.';
          return;
        }
        openSession(account);
      }
      status.textContent = '';
    } catch {
      status.textContent = 'No se pudo completar el acceso. Abre la versión local servida, HTTPS o el APK actualizado.';
    } finally {
      submit.disabled = toggle.disabled = false;
      roles.forEach(input => { input.disabled = false; });
    }
  });

  document.getElementById('logout').addEventListener('click', () => {
    sessionStorage.removeItem(sessionKey);
    form.reset();
    registering = false;
    status.textContent = '';
    render();
    history.replaceState(null, '', '#acceso');
    openPage();
    form.elements.namedItem('email').focus();
  });

  render();
  return { session };
})();