import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ToastController,
  type ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  camera,
  checkmark,
  checkmarkCircle,
  lockClosedOutline,
  locationOutline,
  mapOutline,
  navigateOutline,
  refreshOutline,
  warningOutline,
} from 'ionicons/icons';

import { MapPickerComponent } from '../../components/map-picker/map-picker.component';
import type { LatLng } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { type CapturedPhoto, PhotoService } from '../../services/photo.service';
import { ReminderService } from '../../services/reminder.service';
import { SpotService } from '../../services/spot.service';

/** Where the photo was taken: measured by GPS or chosen on the map by the user */
type Position = LatLng & { source: 'gps'; accuracy: number };
type Pinned = LatLng & { source: 'map' };

/** GPS accuracy above this is flagged to the user (metres) */
const POOR_ACCURACY = 100;

@Component({
  selector: 'app-post',
  templateUrl: 'post.page.html',
  styleUrls: ['post.page.scss'],
  imports: [
    DecimalPipe,
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonContent,
    IonButton,
    IonIcon,
    IonTextarea,
    IonSpinner,
    IonModal,
    MapPickerComponent,
  ],
})
export class PostPage implements ViewWillEnter {
  private readonly photos = inject(PhotoService);
  private readonly spots = inject(SpotService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);
  private readonly reminders = inject(ReminderService);

  readonly checking = signal(true);
  readonly alreadyPosted = signal(false);
  readonly photo = signal<CapturedPhoto | null>(null);
  readonly position = signal<Position | Pinned | null>(null);
  readonly locating = signal(false);
  readonly locationError = signal('');
  readonly busy = signal(false);
  readonly error = signal('');
  hint = '';

  /** "Choose on map" dialog */
  readonly mapOpen = signal(false);
  readonly mapDraft = signal<LatLng | null>(null);

  readonly poorAccuracy = computed(() => {
    const p = this.position();
    return p?.source === 'gps' && p.accuracy > POOR_ACCURACY;
  });
  /** Explains why the Post button is disabled (self-descriptiveness) */
  readonly blocker = computed(() => {
    if (!this.photo()) return 'Add a photo first';
    if (this.locating()) return 'Finding your location…';
    if (!this.position()) return 'Add the location to post';
    return '';
  });

  constructor() {
    addIcons({
      camera,
      locationOutline,
      navigateOutline,
      mapOutline,
      refreshOutline,
      checkmark,
      checkmarkCircle,
      lockClosedOutline,
      warningOutline,
      alertCircleOutline,
    });
  }

  async ionViewWillEnter(): Promise<void> {
    try {
      this.alreadyPosted.set(await this.spots.postedToday());
    } catch {
      this.alreadyPosted.set(false);
    } finally {
      this.checking.set(false);
    }
  }

  async takePhoto(): Promise<void> {
    this.error.set('');
    // Fetch the location together with the photo, unless the user already set one
    if (!this.position()) void this.useCurrentLocation();
    try {
      const shot = await this.photos.capture();
      if (shot) {
        const old = this.photo();
        if (old) URL.revokeObjectURL(old.previewUrl);
        this.photo.set(shot);
      }
    } catch (e) {
      const msg = errorMessage(e);
      // Cancelling the camera is not an error
      if (!/cancel/i.test(msg)) this.error.set(msg);
    }
  }

  async useCurrentLocation(): Promise<void> {
    this.locating.set(true);
    this.locationError.set('');
    try {
      const pos = await this.photos.currentPosition();
      this.position.set({ ...pos, source: 'gps' });
    } catch {
      // Keep a location the user chose on the map in the meantime
      if (!this.position()) {
        this.locationError.set(
          'We couldn’t find your location. Allow location access, or choose the place on the map.',
        );
      }
    } finally {
      this.locating.set(false);
    }
  }

  openMap(): void {
    const p = this.position();
    this.mapDraft.set(p ? { lat: p.lat, lng: p.lng } : null);
    this.mapOpen.set(true);
  }

  confirmMap(): void {
    const draft = this.mapDraft();
    if (!draft) return;
    this.position.set({ ...draft, source: 'map' });
    this.locationError.set('');
    this.mapOpen.set(false);
  }

  async post(): Promise<void> {
    const photo = this.photo();
    const pos = this.position();
    if (!photo || !pos) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.spots.createSpot(photo.blob, { lat: pos.lat, lng: pos.lng }, this.hint);
      URL.revokeObjectURL(photo.previewUrl);
      this.photo.set(null);
      this.position.set(null);
      this.hint = '';
      this.alreadyPosted.set(true);
      // Today's reminder is no longer needed
      void this.reminders.refresh(true).catch(() => undefined);
      const t = await this.toast.create({
        message: 'Posted. Your friends’ photos are unlocked.',
        duration: 3000,
        color: 'primary',
        icon: 'checkmark-circle',
        position: 'top',
      });
      await t.present();
      await this.router.navigateByUrl('/tabs/feed');
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
