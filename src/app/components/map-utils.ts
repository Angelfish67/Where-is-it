import * as L from 'leaflet';

export function addBaseLayer(map: L.Map): void {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(map);
}

export function pinIcon(kind: 'me' | 'solution' | 'other', label = ''): L.DivIcon {
  return L.divIcon({
    className: `pin pin-${kind}`,
    html: `<span>${label}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
}
