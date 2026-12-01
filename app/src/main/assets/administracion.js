(() => {
  const status = byId('admin-status');
  const routeForm = byId('route-form');
  const assignmentForm = byId('assignment-form');
  const assignmentRoute = byId('assignment-route');

  function renderPanels(preferredId = assignmentRoute.value) {
    byId('home-routes').innerHTML = routes.map(route => `
      <button class="card row result" data-view="${route.id}">${badge(route)}<div>
      <h3>${escapeHtml(route.title)}</h3><p class="meta">${route.stops.length} paradas · ${route.bus ? 'Buseta #' + route.bus : 'Sin buseta asignada'}</p></div></button>`
    ).join('') || '<p class="intro">Aún no hay rutas disponibles.</p>';

    assignmentRoute.replaceChildren(new Option('Selecciona una ruta', ''), ...routes.map(route =>
      new Option(route.id + ' · ' + route.title, route.id)));
    if (findRoute(preferredId)) assignmentRoute.value = preferredId;
    assignmentForm.querySelector('button').disabled = !routes.length;
    byId('admin-routes').innerHTML = routes.map(route => `
      <article class="card admin-card">
        <div class="row">${badge(route)}<div><h3>${escapeHtml(route.title)}</h3>
        <p class="meta">${route.bus ? 'Buseta #' + route.bus + ' · ' + escapeHtml(route.plate) + ' · ' + escapeHtml(route.driver) : 'Sin buseta asignada'}</p></div></div>
        <div class="actions"><button class="action outline" data-admin-assign="${route.id}">${route.bus ? 'Cambiar buseta' : 'Asignar buseta'}</button>
        ${route.bus ? `<button class="action outline" data-admin-unassign="${route.id}">Quitar buseta</button>` : ''}
        <button class="action remove" data-admin-remove="${route.id}">Retirar ruta</button></div>
      </article>`).join('') || '<p class="intro">Agrega una ruta para empezar.</p>';
  }

  function populateAssignment() {
    const route = findRoute(assignmentRoute.value);
    for (const name of ['bus', 'plate', 'driver']) {
      assignmentForm.elements.namedItem(name).value = route?.[name] || '';
    }
  }

  function commit(next, message, preferredId) {
    if (access.session()?.role !== 'admin') return false;
    try {
      localStorage.setItem(routeKey, JSON.stringify(next));
    } catch {
      status.textContent = 'No se pudieron guardar los cambios en esta instalación.';
      return false;
    }
    catalog = next;
    routes = catalog.filter(route => !route.removed);
    if (!findRoute(filter)) filter = '';
    if (!findRoute(selected)?.bus) selected = '';
    renderPanels(preferredId);
    populateAssignment();
    renderMap();
    renderRoutes();
    renderSearch();
    renderHistory();
    status.textContent = message;
    showNotice(message);
    return true;
  }

  routeForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(routeForm);
    const read = name => String(data.get(name)).trim();
    const id = read('code').toUpperCase();
    const title = read('title');
    const origin = read('origin');
    const destination = read('destination');
    const stops = read('stops').split(/\r?\n/).map(stop => stop.trim()).filter(Boolean);
    if (!/^[A-Z0-9]{1,8}$/.test(id) || !title || !origin || !destination || stops.length < 2) {
      status.textContent = 'Usa un código de letras o números, completa los datos y escribe al menos dos paradas.';
      return;
    }
    if (findRoute(id)) {
      status.textContent = 'Ya existe una ruta activa con el código ' + id + '.';
      return;
    }
    const route = { id, title, origin, destination, stops, color: read('color'), duration: Number(read('duration')), custom: true };
    const next = [...catalog.filter(item => item.id !== id), route];
    if (commit(next, 'Ruta ' + id + ' agregada.', id)) routeForm.reset();
  });

  assignmentRoute.addEventListener('change', populateAssignment);
  assignmentForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(assignmentForm);
    const route = findRoute(String(data.get('route')));
    if (!route) return;
    const bus = Number(data.get('bus'));
    const plate = String(data.get('plate')).trim().toUpperCase();
    const driver = String(data.get('driver')).trim();
    if (!plate || !driver) {
      status.textContent = 'Completa la placa y el nombre del conductor.';
      return;
    }
    if (routes.some(item => item.id !== route.id && (item.bus === bus || item.plate === plate))) {
      status.textContent = 'Esa buseta o placa ya está asignada a otra ruta.';
      return;
    }
    const updated = { ...route, bus, plate, driver, speed: route.speed || 30, occupancy: route.occupancy || 'Media' };
    commit(catalog.map(item => item.id === route.id ? updated : item), 'Buseta #' + bus + ' asignada a la ruta ' + route.id + '.', route.id);
  });

  byId('admin-routes').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { adminAssign, adminUnassign, adminRemove } = button.dataset;
    const route = findRoute(adminAssign || adminUnassign || adminRemove);
    if (!route) return;
    if (adminAssign) {
      assignmentRoute.value = route.id;
      populateAssignment();
      assignmentForm.elements.namedItem('bus').focus();
      return;
    }
    if (adminRemove && !window.confirm('¿Retirar la ruta ' + route.id + ' del mapa y la búsqueda?')) return;
    const updated = { ...route, bus: null, driver: '', plate: '', removed: Boolean(adminRemove) };
    const message = adminRemove ? 'Ruta ' + route.id + ' retirada.' : 'Buseta quitada de la ruta ' + route.id + '.';
    if (commit(catalog.map(item => item.id === route.id ? updated : item), message, route.id)) {
      const nextControl = adminRemove ? routeForm.elements.namedItem('code') : assignmentRoute;
      nextControl.focus();
    }
  });

  renderPanels();
})();