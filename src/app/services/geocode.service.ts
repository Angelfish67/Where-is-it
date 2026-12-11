import { Injectable } from '@angular/core';

import type { LatLng } from '../core/models';

export interface Place extends LatLng {
  title: string;
  detail: string;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: Partial<Record<'name' | 'street' | 'housenumber' | 'postcode' | 'city' | 'state' | 'country', string>>;
}

@Injectable({ providedIn: 'root' })
export class GeocodeService {
  private controller?: AbortController;

  async search(query: string, near?: LatLng): Promise<Place[]> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;

    const params = new URLSearchParams({ q: query, limit: '5' });
    if (near) {
      params.set('lat', near.lat.toFixed(3));
      params.set('lon', near.lng.toFixed(3));
    }
    const res = await fetch(`https://photon.komoot.io/api/?${params}`, { signal: controller.signal });
    if (!res.ok) throw new Error('Address search is not available right now. Tap the map instead.');
    const data = (await res.json()) as { features: PhotonFeature[] };
    return data.features.map((f) => this.toPlace(f));
  }

  private toPlace(f: PhotonFeature): Place {
    const p = f.geometry.coordinates;
    const a = f.properties;
    const street = [a.street, a.housenumber].filter(Boolean).join(' ');
    const title = a.name ?? (street || a.city || 'Unnamed place');
    const town = [a.postcode, a.city].filter(Boolean).join(' ');
    const detail = [a.name && street ? street : '', town, a.country].filter((x) => x && x !== title).join(', ');
    return { lat: p[1], lng: p[0], title, detail };
  }
}
