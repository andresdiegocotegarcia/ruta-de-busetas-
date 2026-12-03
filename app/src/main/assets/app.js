const defaultRoutes = [
  { id: 'C1', color: '#2977f5', title: 'San Luis - Av. 0 - Centro - UFPS',
    origin: 'San Luis', destination: 'UFPS (Universidad)', duration: 25,
    stops: ['San Luis (Calle 4)', 'Avenida Cero (Sur)', 'Parque Santander (Centro)', 'Avenida Cero (Norte)', 'Redonda Terminal', 'UFPS (Universidad)'],
    bus: 19, driver: 'Luis Gómez', plate: 'TTA-145', speed: 32, occupancy: 'Alta' },
  { id: 'E1', color: '#00e382', title: 'Prados del Norte - Terminal - Centro',
    historyTitle: 'Prados del Norte - Terminal - Ventura Plaza', origin: 'Prados del Norte', destination: 'Ventura Plaza', duration: 30,
    stops: ['Prados del Norte', 'Terminal de Transportes', 'Ventura Plaza', 'Avenida Cero', 'Parque Santander (Centro)'],
    bus: 24, driver: 'Ana Torres', plate: 'TTA-208', speed: 26, occupancy: 'Media' },
  { id: 'G1', color: '#ffa800', title: 'La Libertad - Guaimaral - Centro',
    origin: 'La Libertad', destination: 'Centro', duration: 20,
    stops: ['La Libertad', 'Guaimaral', 'Parque Santander (Centro)'],
    bus: 35, driver: 'Carlos Pérez', plate: 'TTA-314', speed: 29, occupancy: 'Baja' }
];
const sampleTrips = [
  { id: 'C1', date: 'Ayer, 2:30 PM' },
  { id: 'E1', date: 'Hace 3 días, 9:15 AM' },
  { id: 'G1', date: 'Hace 5 días, 6:45 PM' }
];
const byId = id => document.getElementById(id);
const routeKey = 'busetas-cucuta-routes';
let catalog = defaultRoutes;
try {
  const saved = JSON.parse(localStorage.getItem(routeKey));
  if (Array.isArray(saved)) catalog = saved;
} catch (error) {
  console.warn('No se pudo leer el catálogo local.', error);
}
let routes = catalog.filter(route => !route.removed);
const findRoute = id => routes.find(route => route.id === id);
const historicalRoute = id => catalog.find(route => route.id === id);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const badge = (route, round = false, neutral = false) =>
  `<span class="badge ${round ? 'round' : ''}" ${neutral ? '' : 'style="--route:' + route.color + '"'}>${route.id}</span>`;
const query = byId('query');
const busSelection = byId('bus-selection');
const pages = [...document.querySelectorAll('main > section')];
const links = [...document.querySelectorAll('nav a, .help-link, #login-link')];
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let filter = '';
let selected = routes.find(route => route.bus)?.id || '';
let noticeTimer;
let pausedAt = motionPreference.matches ? Date.now() : null;
let pausedDuration = 0;
let trips = sampleTrips;
let historyOwner;
function historyKey() {
  return 'trips:' + (access.session()?.email || '');
}
function loadHistory() {
  if (historyOwner === historyKey()) return;
  historyOwner = historyKey();
  trips = sampleTrips;
  try {
    const previous = JSON.parse(localStorage.getItem(historyOwner));
    if (Array.isArray(previous)) trips = previous.filter(trip => trip && historicalRoute(trip.id) && typeof trip.date === 'string');
  } catch (error) {
    console.warn('El historial local no se pudo leer.', error);
  }
  renderHistory();
}

function renderMap() {
  byId('filters').innerHTML = [['', 'Todas (Cúcuta)'], ...routes.map(route => [route.id, 'Ruta ' + route.id])]
    .map(([id, label]) => `<button data-filter="${id}" aria-pressed="${filter === id}">${label}</button>`).join('');
  const visibleRoutes = routes.filter(route => !filter || route.id === filter);
  busSelection.replaceChildren(new Option('Selecciona una ruta', ''), ...visibleRoutes
    .filter(route => route.bus)
    .map(route => new Option('Ruta ' + route.id + ' · ' + route.title, route.id)));
  busSelection.value = selected;
  busSelection.disabled = busSelection.options.length === 1;
  const lines = visibleRoutes.map(route => {
    const path = follow.mapRoute(route);
    const segments = follow.trace(path.points).map(segment =>
      `<line x1="${segment.x}" y1="${segment.y}" x2="${segment.endX}" y2="${segment.endY}"></line>`).join('');
    const stops = path.stops.map((index, i) => {
      const [x, y] = path.points[index];
      return `<button class="stop" style="left:${x}%;top:${y}%" data-stop-route="${route.id}" data-stop="${i}" aria-label="Ruta ${route.id}, parada ${i + 1}: ${escapeHtml(route.stops[i])}"></button>`;
    }).join('');
    return `<div style="--route:${route.color}"><svg class="route-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${segments}</svg>${stops}</div>`;
  }).join('');
  const labels = follow.labels.map(([x, y, label]) =>
    `<span class="map-label" style="left:${x}%;top:${y}%">${label}</span>`).join('');
  const buses = visibleRoutes.filter(route => route.bus).map(route =>
    `<button class="marker" style="--route:${route.color}" data-bus="${route.id}" aria-label="Bus ${route.bus}, ruta ${route.id}">${route.id}</button>`).join('');
  byId('tracks').innerHTML = lines + labels + buses + (routes.length ? '' : '<p class="intro map-empty">Aún no hay rutas disponibles.</p>');
  const route = findRoute(selected);
  byId('bus').innerHTML = route?.bus ? `<article class="card" aria-labelledby="bus-title">
    <div class="row">${badge(route, true)}<div><h3 id="bus-title" tabindex="-1">Bus #${route.bus} • Ruta ${route.id}</h3>
    <p class="meta">Conductor: ${escapeHtml(route.driver)} | Placa: ${escapeHtml(route.plate)}</p></div>
    <button class="close" data-close aria-label="Cerrar ficha">×</button></div>
    <div class="telemetry"><div>Velocidad<strong>${route.speed} km/h</strong></div>
    <div>Pasajeros<strong class="${route.occupancy === 'Alta' ? 'high' : ''}">${route.occupancy}</strong></div>
    <div>Próximo paradero<strong id="next-stop"></strong></div>
    <div>Llegada estimada<strong id="eta"></strong></div></div>
    <p class="meta direction" id="direction"></p>
    <div class="bus-actions"><button class="action" data-read="${route.id}">Escuchar ruta</button><button class="action outline" data-save="${route.id}">Guardar ruta</button></div></article>` : '';
  updateTracking();
}

busSelection.addEventListener('change', () => {
  selected = busSelection.value;
  renderMap();
  if (selected) byId('bus-title').focus();
});

function updatePauseButton() {
  byId('toggle').setAttribute('aria-pressed', pausedAt !== null);
  byId('tracking-state').textContent = pausedAt === null ? '' : 'Seguimiento en pausa';
}

function updateTracking() {
  const now = (pausedAt ?? Date.now()) - pausedDuration;
  for (const marker of byId('tracks').querySelectorAll('[data-bus]')) {
    const route = findRoute(marker.dataset.bus);
    const { x, y, stop, eta, returning } = follow.position(route, now);
    marker.style.left = x + '%';
    marker.style.top = y + '%';
    if (route.id === selected) {
      byId('next-stop').textContent = route.stops[stop];
      byId('eta').textContent = eta + ' min';
      byId('direction').textContent = 'Sentido: ' + (returning ? route.origin : route.destination);
    }
  }
}

function setTrackingPaused(paused) {
  if (paused === (pausedAt !== null)) return;
  if (paused) {
    pausedAt = Date.now();
  } else {
    pausedDuration += Date.now() - pausedAt;
    pausedAt = null;
  }
  updatePauseButton();
  updateTracking();
}
byId('toggle').addEventListener('click', () => setTrackingPaused(pausedAt === null));
updatePauseButton();
motionPreference.addEventListener('change', event => {
  if (event.matches) setTrackingPaused(true);
});
setInterval(() => {
  if (pausedAt === null && !byId('mapa').hidden) updateTracking();
}, 1000);

function renderRoutes() {
  byId('routes').innerHTML = routes.map(route => `<article class="card">
  <div class="row">${badge(route)}<div><h3>${escapeHtml(route.title)}</h3><p class="meta">Origen: ${escapeHtml(route.origin)}<br>Destino: ${escapeHtml(route.destination)}</p></div></div>
  <strong class="stops-label">Paradas principales:</strong><ol class="stops">${route.stops.map(stop => '<li>' + escapeHtml(stop) + '</li>').join('')}</ol>
  <p class="meta route-access">Accesibilidad de vehículos y paraderos por confirmar.</p>
  <div class="actions"><button class="action outline" data-read="${route.id}" data-read-stops>Oír paradas de la ruta ${route.id}</button><button class="action outline" data-save="${route.id}">Guardar ruta ${route.id}</button>
  <button class="action" data-view="${route.id}">Ver ruta ${route.id} en el mapa</button></div></article>`).join('') || '<p class="intro">Aún no hay rutas disponibles.</p>';
}

function renderHistory() {
  byId('history').replaceChildren(...trips.map(trip => {
    const route = historicalRoute(trip.id);
    const card = document.createElement('article');
    card.className = 'card row trip';
    card.innerHTML = `${badge(route, true, true)}<div><h3>${escapeHtml(route.historyTitle || route.title)}</h3>
      <p class="meta"></p></div><p class="fare">$2.800<br>COP</p>`;
    card.querySelector('.meta').textContent = 'Fecha: ' + trip.date + ' • Duración: ' + route.duration + ' mins';
    return card;
  }));
}

function normalize(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function renderSearch() {
  const term = normalize(query.value);
  const matches = routes.filter(route => normalize(
    [route.id, route.title, route.origin, route.destination, ...route.stops].join(' ')
  ).includes(term));
  byId('results').innerHTML = !term ? '' : matches.length ? matches.map(route =>
    `<button class="card row result" data-view="${route.id}">${badge(route)}
      <span><strong>${escapeHtml(route.title)}</strong><span class="meta result-detail">Ver recorrido en el mapa</span></span></button>`
  ).join('') : '<p class="intro">No encontramos una ruta para ese destino.</p>';
  byId('search-status').textContent = term
    ? matches.length === 1 ? 'Una ruta encontrada.' : matches.length + ' rutas encontradas.'
    : '';
}

function openPage() {
  const id = location.hash.slice(1);
  if (id === 'screen') return;
  const session = access.session();
  const isAdmin = session?.role === 'admin';
  const fallback = isAdmin ? 'administracion' : session ? 'inicio' : 'acceso';
  const allowed = pages.some(page => page.id === id) &&
    (id !== 'administracion' || isAdmin) && (id !== 'historial' || session) &&
    (id !== 'acceso' || !session);
  const active = allowed ? id : fallback;
  if (active !== id) history.replaceState(null, '', '#' + active);
  document.body.classList.toggle('signed-out', !session);
  byId('admin-shortcut').hidden = !isAdmin;
  byId('admin-nav').hidden = !isAdmin;
  byId('history-nav').hidden = !session;
  byId('login-link').hidden = Boolean(session);
  if (session) loadHistory();
  if (active === 'mapa') updateTracking();
  for (const page of pages) page.hidden = page.id !== active;
  for (const link of links) {
    if (link.hash === '#' + active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  byId('screen').scrollTop = 0;
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { bus, view, save } = button.dataset;
  if (button.hasAttribute('data-filter')) {
    filter = button.dataset.filter;
    selected = findRoute(filter)?.bus ? filter : '';
    renderMap();
    const replacement = [...byId('filters').children].find(item => item.dataset.filter === filter);
    replacement.focus({ preventScroll: true });
    showNotice(filter ? 'Mostrando ruta ' + filter : 'Mostrando todas las rutas');
  } else if (bus) {
    selected = bus;
    renderMap();
    byId('bus-title').focus();
  } else if (button.hasAttribute('data-close')) {
    const lastBus = selected;
    selected = '';
    renderMap();
    const lastMarker = byId('tracks').querySelector('[data-bus="' + lastBus + '"]');
    (lastMarker || busSelection).focus();
  } else if (view) {
    filter = view;
    selected = findRoute(view)?.bus ? view : '';
    renderMap();
    location.hash = 'mapa';
  } else if (button.dataset.stopRoute) {
    const route = findRoute(button.dataset.stopRoute);
    showNotice('Ruta ' + route.id + ' · ' + route.stops[Number(button.dataset.stop)]);
  } else if (save && access.session()) {
    const date = new Date().toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Bogota' });
    try {
      const updated = [{ id: save, date }, ...trips];
      localStorage.setItem(historyKey(), JSON.stringify(updated));
      trips = updated;
      renderHistory();
      showNotice('Ruta ' + save + ' guardada en el historial');
    } catch (error) {
      showNotice('No se pudo guardar la ruta');
    }
  }
});
function showNotice(message) {
  byId('notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { byId('notice').textContent = ''; }, 2400);
}
query.addEventListener('input', renderSearch);
window.addEventListener('hashchange', () => {
  openPage();
  if (location.hash === '#buscar') {
    query.focus();
  } else {
    const heading = pages.find(page => !page.hidden)?.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
    } else byId('screen').focus();
  }
});
document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  byId('screen').focus();
});
renderMap();
renderRoutes();
renderHistory();
openPage();
