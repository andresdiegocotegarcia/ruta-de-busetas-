// Coordenadas relativas al plano esquemático, de 0 a 100.
const follow = (() => {
  const geometry = {
    C1: [[84,76],[84,58],[47,58],[47,41],[47,29],[47,24],[47,17]],
    E1: [[76,17],[76,29],[62,29],[62,58],[38,58],[38,41],[47,41]],
    G1: [[14,62],[30,62],[30,43],[47,43],[47,41]]
  };
  const stops = {
    C1: [0,2,3,4,5,6],
    E1: [0,1,2,4,6],
    G1: [0,2,4]
  };
  const labels = [
    [84,76,'San Luis'],[47,17,'UFPS'],[62,29,'Ventura Plaza'],
    [76,17,'Prados del Norte'],[47,41,'Parque Santander'],[14,62,'La Libertad'],
    [30,43,'Guaimaral'],[76,29,'Terminal']
  ];
  const started = Date.now();
  const initial = { C1: 0.28, E1: 0.24, G1: 0.05 };

  function mapRoute(route) {
    if (geometry[route.id] && stops[route.id].length === route.stops.length && !route.custom) {
      return { points: geometry[route.id], stops: stops[route.id] };
    }
    const offset = [...route.id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 15;
    const points = route.stops.map((_, i) => {
      const progress = i / (route.stops.length - 1);
      return [18 + 56 * progress + offset, 72 - 50 * progress + Math.sin(i * 1.5) * 10];
    });
    return { points, stops: points.map((_, i) => i) };
  }

  function position(route, now = Date.now()) {
    const { points, stops: stopIndices } = mapRoute(route);
    const progress = ((initial[route.id] ?? 0) + Math.max(0, now - started) / 90000) % 2;
    const returning = progress >= 1;
    const index = (returning ? 2 - progress : progress) * (points.length - 1);
    const from = Math.min(Math.floor(index), points.length - 2);
    const ratio = index - from;
    const [x, y] = points[from].map((value, axis) => value + (points[from + 1][axis] - value) * ratio);
    const nextStop = returning
      ? stopIndices.filter(point => point < index).pop() ?? 0
      : stopIndices.find(point => point > index) ?? points.length - 1;
    const eta = Math.max(1, Math.ceil(Math.abs(nextStop - index) * route.duration / (points.length - 1)));
    return { x, y, stop: stopIndices.indexOf(nextStop), eta, returning };
  }

  function trace(points) {
    return points.slice(1).map(([x, y], i) => {
      const [previousX, previousY] = points[i];
      return { x: previousX, y: previousY, endX: x, endY: y };
    });
  }

  return { mapRoute, labels, position, trace };
})();