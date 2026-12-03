(() => {
  const android = window.BusetasVoice;
  let installPrompt;
  const installButton = byId('install-app');
  const installGuide = byId('install-guide');
  const guide = byId('voice-guide');
  const fontSize = byId('font-size');
  const settings = [...document.querySelectorAll('[data-setting]')];

  function savePreference(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  function readPreference(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function stopVoice() {
    if (android) android.stop();
    else window.speechSynthesis?.cancel();
  }

  function speak(text) {
    guide.pause();
    if (android) {
      android.speak(text);
    } else if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
      stopVoice();
      const message = new SpeechSynthesisUtterance(text);
      message.lang = 'es-CO';
      message.rate = 0.9;
      speechSynthesis.speak(message);
    } else {
      showNotice('Puedes usar el lector de pantalla para leer esta información.');
    }
  }

  function applyFontSize(value) {
    fontSize.value = value;
    document.documentElement.dataset.fontSize = value;
  }

  const savedSize = readPreference('busetas-font-size');
  applyFontSize([...fontSize.options].some(option => option.value === savedSize) ? savedSize :
    readPreference('large-text') === 'on' ? '125' : '100');
  fontSize.addEventListener('change', () => {
    applyFontSize(fontSize.value);
    savePreference('busetas-font-size', fontSize.value);
  });

  function applySetting(control, active) {
    const key = control.dataset.setting;
    document.body.classList.toggle(key, active);
    control.setAttribute('aria-pressed', active);
    if (key === 'reduce-motion' && active) setTrackingPaused(true);
  }

  for (const control of settings) {
    const key = control.dataset.setting;
    applySetting(control, readPreference(key) === 'on');
    control.addEventListener('click', () => {
      const active = control.getAttribute('aria-pressed') !== 'true';
      applySetting(control, active);
      savePreference(key, active ? 'on' : 'off');
    });
  }
  byId('reset-preferences').addEventListener('click', () => {
    applyFontSize('100');
    savePreference('busetas-font-size', '100');
    for (const control of settings) {
      applySetting(control, false);
      savePreference(control.dataset.setting, 'off');
    }
    byId('preferences-status').textContent = 'Se restablecieron los ajustes de accesibilidad.';
  });

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-read]');
    if (!button) return;
    const value = button.dataset.read;
    const route = findRoute(value === 'current' ? selected || filter : value);
    if (!route) {
      speak('Rutas disponibles. ' + routes.map(item => item.id + ', ' + item.title).join('. ') + '.');
      return;
    }
    if (button.hasAttribute('data-read-stops')) {
      speak('Ruta ' + route.id + '. Paradas: ' + route.stops.join('. ') + '.');
      return;
    }
    if (!route.bus) {
      speak('Ruta ' + route.id + '. Por ahora está sin buseta asignada. Paradas: ' + route.stops.join('. ') + '.');
      return;
    }
    const current = follow.position(route, (pausedAt ?? Date.now()) - pausedDuration);
    const direction = current.returning ? route.origin : route.destination;
    speak('Simulación. Ruta ' + route.id + ', sentido ' + direction + '. Próximo paradero: ' +
      route.stops[current.stop] + '. Llegada estimada: ' + current.eta + ' minutos.');
  });
  byId('stop-voice').addEventListener('click', stopVoice);
  guide.addEventListener('play', stopVoice);

  if (android || window.matchMedia('(display-mode: standalone)').matches) {
    installGuide.textContent = 'Ya estás usando la versión instalada.';
    installButton.hidden = true;
  } else {
    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      installPrompt = event;
    });
    window.addEventListener('appinstalled', () => {
      installButton.hidden = true;
      installGuide.textContent = 'La aplicación web quedó instalada.';
    });
    installButton.addEventListener('click', async () => {
      if (installPrompt) {
        const prompt = installPrompt;
        installPrompt = null;
        await prompt.prompt();
      } else {
        installGuide.textContent = 'Abre el menú del navegador y elige Instalar aplicación o Añadir a pantalla de inicio. En un celular, la página debe abrirse desde una dirección HTTPS.';
      }
    });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Caché sin conexión:', error));
    }
  }
})();
