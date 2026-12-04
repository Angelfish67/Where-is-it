import * as L from 'leaflet';

/** OpenStreetMap tiles (free, no API key needed) */
export function addBaseLayer(map: L.Map): void {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap',
  }).addTo(map);
}

/** HTML pins instead of Leaflet's default marker images (those need extra setup in Angular builds) */
export function pinIcon(kind: 'me' | 'solution' | 'other', label = ''): L.DivIcon {
  return L.divIcon({
    className: `pin pin-${kind}`,
    html: `<span>${label}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
  });
}
