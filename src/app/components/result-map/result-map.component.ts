import { Component, type ElementRef, type OnDestroy, afterNextRender, effect, input, viewChild } from '@angular/core';
import * as L from 'leaflet';

import type { LatLng, LeaderboardEntry } from '../../core/models';
import { addBaseLayer, pinIcon } from '../map-utils';

/** Result: solution, all guesses and a line from your guess to the solution */
@Component({
  selector: 'app-result-map',
  template: `<div #map class="map"></div>`,
  styles: [':host{display:block;height:100%}.map{height:100%;width:100%}'],
})
export class ResultMapComponent implements OnDestroy {
  readonly solution = input<LatLng | null>(null);
  readonly guesses = input<LeaderboardEntry[]>([]);
  readonly myId = input<string | null>(null);

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');
  private map?: L.Map;
  private layer = L.layerGroup();
  private fitted = false;
  private resize?: ResizeObserver;

  constructor() {
    afterNextRender(() => {
      this.map = L.map(this.mapEl().nativeElement).setView([46.8, 8.23], 8);
      addBaseLayer(this.map);
      this.layer.addTo(this.map);
      this.resize = new ResizeObserver(() => this.map?.invalidateSize());
      this.resize.observe(this.mapEl().nativeElement);
      this.draw();
    });
    effect(() => this.draw());
  }

  private draw(): void {
    const solution = this.solution();
    const guesses = this.guesses();
    const myId = this.myId();
    if (!this.map || !solution) return;

    this.layer.clearLayers();
    const points: L.LatLngExpression[] = [[solution.lat, solution.lng]];

    for (const g of guesses) {
      const mine = g.user_id === myId;
      const pos: L.LatLngExpression = [g.lat, g.lng];
      points.push(pos);
      if (mine) {
        L.polyline([pos, [solution.lat, solution.lng]], { color: '#e8452c', weight: 3, dashArray: '6 6' }).addTo(
          this.layer,
        );
      }
      L.marker(pos, { icon: pinIcon(mine ? 'me' : 'other', String(g.place)), zIndexOffset: mine ? 500 : 0 })
        .bindTooltip(mine ? 'You' : g.username, { direction: 'top', offset: [0, -28] })
        .addTo(this.layer);
    }
    L.marker([solution.lat, solution.lng], { icon: pinIcon('solution', '★'), zIndexOffset: 1000 })
      .bindTooltip('Photo location', { direction: 'top', offset: [0, -28] })
      .addTo(this.layer);

    // Only zoom on first draw so live guesses do not move the view
    if (!this.fitted) {
      this.fitted = true;
      if (points.length === 1) this.map.setView(points[0], 15);
      else this.map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
    }
  }

  ngOnDestroy(): void {
    this.resize?.disconnect();
    this.map?.remove();
  }
}
