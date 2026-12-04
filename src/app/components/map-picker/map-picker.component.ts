import {
  Component,
  type ElementRef,
  type OnDestroy,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { closeCircle, locateOutline, locationOutline, searchOutline } from 'ionicons/icons';
import * as L from 'leaflet';

import type { LatLng } from '../../core/models';
import { GeocodeService, type Place } from '../../services/geocode.service';
import { PhotoService } from '../../services/photo.service';
import { addBaseLayer, pinIcon } from '../map-utils';

/**
 * Map where the player sets a pin by tapping (a guess, or the location of their own photo).
 * The pin can be moved by tapping again or dragging, or placed by searching an address.
 */
@Component({
  selector: 'app-map-picker',
  imports: [IonIcon, IonSpinner],
  template: `
    <div #map class="map" role="application" [attr.aria-label]="'Map: ' + prompt()"></div>

    @if (search()) {
      <div class="search" role="search">
        <ion-icon name="search-outline" aria-hidden="true"></ion-icon>
        <input
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          placeholder="Search an address or place"
          aria-label="Search an address or place"
          [value]="query()"
          (input)="onQuery($any($event.target).value)"
          (keydown.enter)="runSearch(); $any($event.target).blur()"
        />
        @if (searching()) {
          <ion-spinner name="crescent" aria-label="Searching"></ion-spinner>
        } @else if (query()) {
          <button type="button" class="clear" (click)="resetSearch()" aria-label="Clear search">
            <ion-icon name="close-circle" aria-hidden="true"></ion-icon>
          </button>
        }
      </div>
      @if (results().length || searchError()) {
        <ul class="results" role="listbox" aria-label="Search results">
          @for (r of results(); track $index) {
            <li role="option" [attr.aria-selected]="false">
              <button type="button" (click)="choose(r)">
                <ion-icon name="location-outline" aria-hidden="true"></ion-icon>
                <span>
                  <strong>{{ r.title }}</strong>
                  @if (r.detail) {
                    <small>{{ r.detail }}</small>
                  }
                </span>
              </button>
            </li>
          }
          @if (searchError()) {
            <li class="none">{{ searchError() }}</li>
          }
        </ul>
      }
    }

    @if (!hasPin() && !results().length) {
      <div class="hint" aria-live="polite">{{ prompt() }}</div>
    }

    <button
      type="button"
      class="locate"
      (click)="centreOnMe()"
      [disabled]="locating()"
      aria-label="Centre map on my location"
    >
      @if (locating()) {
        <ion-spinner name="crescent"></ion-spinner>
      } @else {
        <ion-icon name="locate-outline" aria-hidden="true"></ion-icon>
      }
    </button>
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      height: 100%;
    }
    .map {
      height: 100%;
      width: 100%;
    }
    .search {
      position: absolute;
      z-index: 600;
      top: 10px;
      left: 10px;
      right: 10px;
      height: 46px;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 8px 0 14px;
      border-radius: 12px;
      background: var(--ion-background-color);
      color: var(--ion-text-color);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
    }
    .search > ion-icon {
      flex: none;
      font-size: 18px;
      color: var(--app-muted);
    }
    .search input {
      flex: 1;
      min-width: 0;
      height: 100%;
      border: 0;
      outline: 0;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 16px;
    }
    .search input::-webkit-search-cancel-button {
      display: none;
    }
    .search ion-spinner {
      width: 20px;
      height: 20px;
      margin-right: 8px;
    }
    .search .clear {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border: 0;
      background: none;
      color: var(--app-muted);
      font-size: 20px;
      cursor: pointer;
    }
    .results {
      position: absolute;
      z-index: 600;
      top: 62px;
      left: 10px;
      right: 10px;
      margin: 0;
      padding: 4px 0;
      list-style: none;
      border-radius: 12px;
      background: var(--ion-background-color);
      color: var(--ion-text-color);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
      max-height: 60%;
      overflow-y: auto;
    }
    .results button {
      width: 100%;
      min-height: 52px;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 14px;
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .results button ion-icon {
      flex: none;
      font-size: 20px;
      color: var(--app-muted);
    }
    .results span {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .results strong {
      font-size: 15px;
      font-weight: 600;
    }
    .results small {
      color: var(--app-muted);
      font-size: 13px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .results .none {
      padding: 12px 14px;
      color: var(--app-muted);
      font-size: 14px;
    }
    .hint {
      position: absolute;
      z-index: 500;
      left: 50%;
      top: 66px;
      transform: translateX(-50%);
      padding: 8px 14px;
      border-radius: 999px;
      background: rgba(0, 0, 0, 0.8);
      color: #fff;
      font-size: 14px;
      font-weight: 700;
      white-space: nowrap;
      pointer-events: none;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
    }
    .locate {
      position: absolute;
      z-index: 500;
      right: 12px;
      bottom: 12px;
      width: 48px;
      height: 48px;
      display: grid;
      place-items: center;
      border: 0;
      border-radius: 50%;
      background: #000;
      color: #fff;
      font-size: 22px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
      cursor: pointer;
    }
    .locate ion-spinner {
      width: 20px;
      height: 20px;
    }
  `,
})
export class MapPickerComponent implements OnDestroy {
  /** Initial map centre, e.g. the player's position */
  readonly start = input<LatLng | null>(null);
  /** Pin that is already set when the map opens (e.g. when editing a location) */
  readonly initialPin = input<LatLng | null>(null);
  /** Instruction shown until a pin is placed */
  readonly prompt = input('Tap the map to place your guess');
  /** Show the address search bar */
  readonly search = input(true);
  readonly picked = output<LatLng | null>();

  readonly hasPin = signal(false);
  readonly locating = signal(false);
  readonly query = signal('');
  readonly results = signal<Place[]>([]);
  readonly searching = signal(false);
  readonly searchError = signal('');

  private readonly photos = inject(PhotoService);
  private readonly geocoder = inject(GeocodeService);
  private debounce?: ReturnType<typeof setTimeout>;
  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('map');
  private map?: L.Map;
  private marker?: L.Marker;
  private resize?: ResizeObserver;

  constructor() {
    addIcons({ locateOutline, searchOutline, closeCircle, locationOutline });
    afterNextRender(() => {
      const pin = this.initialPin();
      const start = pin ?? this.start();
      this.map = L.map(this.mapEl().nativeElement, { zoomControl: false }).setView(
        start ? [start.lat, start.lng] : [46.8, 8.23],
        pin ? 15 : start ? 13 : 8,
      );
      addBaseLayer(this.map);
      L.control.zoom({ position: 'bottomleft' }).addTo(this.map);
      this.map.on('click', (e: L.LeafletMouseEvent) => {
        this.results.set([]);
        this.setPin(e.latlng);
      });
      if (pin) this.setPin(L.latLng(pin.lat, pin.lng));

      // Ionic animates pages in – Leaflet has to re-measure afterwards
      this.resize = new ResizeObserver(() => this.map?.invalidateSize());
      this.resize.observe(this.mapEl().nativeElement);
    });
  }

  /** Search as you type (after a short pause, from 3 characters) */
  onQuery(value: string): void {
    this.query.set(value);
    this.searchError.set('');
    clearTimeout(this.debounce);
    if (value.trim().length < 3) {
      this.results.set([]);
      return;
    }
    this.debounce = setTimeout(() => void this.runSearch(), 400);
  }

  async runSearch(): Promise<void> {
    clearTimeout(this.debounce);
    const q = this.query().trim();
    if (q.length < 3) return;
    this.searching.set(true);
    this.searchError.set('');
    try {
      const c = this.map?.getCenter();
      const found = await this.geocoder.search(q, c ? { lat: c.lat, lng: c.lng } : undefined);
      if (q !== this.query().trim()) return; // the user kept typing
      this.results.set(found);
      if (!found.length) this.searchError.set('No place found. Try another spelling or add the town.');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      this.results.set([]);
      this.searchError.set(
        navigator.onLine ? 'Address search is not available right now. Tap the map instead.' : 'You’re offline.',
      );
    } finally {
      this.searching.set(false);
    }
  }

  /** Places the pin on a search result */
  choose(place: Place): void {
    this.query.set(place.detail ? `${place.title}, ${place.detail}` : place.title);
    this.results.set([]);
    this.searchError.set('');
    const ll = L.latLng(place.lat, place.lng);
    this.map?.flyTo(ll, 17, { duration: 0.6 });
    this.setPin(ll);
  }

  resetSearch(): void {
    clearTimeout(this.debounce);
    this.query.set('');
    this.results.set([]);
    this.searchError.set('');
  }

  /** Removes the pin (undo) */
  clear(): void {
    this.marker?.remove();
    this.marker = undefined;
    this.hasPin.set(false);
    this.picked.emit(null);
  }

  async centreOnMe(): Promise<void> {
    this.locating.set(true);
    try {
      const pos = await this.photos.currentPosition();
      this.map?.flyTo([pos.lat, pos.lng], 15, { duration: 0.6 });
    } catch {
      // Location unavailable – the map simply stays where it is
    } finally {
      this.locating.set(false);
    }
  }

  private setPin(latlng: L.LatLng): void {
    if (this.marker) {
      this.marker.setLatLng(latlng);
    } else {
      this.marker = L.marker(latlng, {
        icon: pinIcon('me'),
        draggable: true,
        keyboard: true,
        title: 'Your pin',
      }).addTo(this.map!);
      this.marker.on('dragend', () => this.emit(this.marker!.getLatLng()));
    }
    this.hasPin.set(true);
    this.emit(latlng);
  }

  private emit(latlng: L.LatLng): void {
    this.picked.emit({ lat: latlng.lat, lng: latlng.lng });
  }

  ngOnDestroy(): void {
    clearTimeout(this.debounce);
    this.resize?.disconnect();
    this.map?.remove();
  }
}
