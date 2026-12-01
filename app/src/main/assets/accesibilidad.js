(() => {
  const android = window.BusetasVoice;
  let installPrompt;
  const installButton = byId('install-app');
  const installGuide = byId('install-guide');
  const guide = 'Bienvenido a Busetas Cúcuta. Usa Buscar y escribe tu destino. Pulsa una ruta para consultar su recorrido. En el mapa puedes elegir una ruta y pulsar Escuchar para conocer el próximo paradero. Los datos de seguimiento son simulados.';

  function stopVoice() {
    if (android) android.stop();
    else window.speechSynthesis?.cancel();
  }

  function speak(text) {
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

  for (const control of document.querySelectorAll('[data-setting]')) {
    const key = control.dataset.setting;
    function apply(active) {
      document.body.classList.toggle(key, active);
      control.setAttribute('aria-pressed', active);
    }
    try { apply(localStorage.getItem(key) === 'on'); } catch {}
    control.addEventListener('click', () => {
      const active = control.getAttribute('aria-pressed') !== 'true';
      apply(active);
      try { localStorage.setItem(key, active ? 'on' : 'off'); } catch {}
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-read]');
    if (!button) return;
    const value = button.dataset.read;
    if (value === 'guide') {
      speak(guide);
      return;
    }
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