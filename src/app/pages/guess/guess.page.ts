import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
  type ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  bulbOutline,
  contractOutline,
  expandOutline,
  lockClosedOutline,
  timeOutline,
} from 'ionicons/icons';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { MapPickerComponent } from '../../components/map-picker/map-picker.component';
import { isOpen, timeLeft } from '../../core/format';
import type { LatLng, Spot } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { AuthService } from '../../services/auth.service';
import { PhotoService } from '../../services/photo.service';
import { SpotService } from '../../services/spot.service';

@Component({
  selector: 'app-guess',
  templateUrl: 'guess.page.html',
  styleUrls: ['guess.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    MapPickerComponent,
    EmptyStateComponent,
    RouterLink,
  ],
})
export class GuessPage implements ViewWillEnter {
  /** From the route /spot/:id */
  readonly id = input.required<string>();

  private readonly spots = inject(SpotService);
  private readonly auth = inject(AuthService);
  private readonly photos = inject(PhotoService);
  private readonly router = inject(Router);
  private readonly alerts = inject(AlertController);

  private readonly picker = viewChild(MapPickerComponent);

  readonly spot = signal<Spot | null>(null);
  readonly photoUrl = signal('');
  readonly start = signal<LatLng | null>(null);
  readonly ready = signal(false);
  readonly guess = signal<LatLng | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly zoomed = signal(false);
  /** You can only guess after posting your own photo today */
  readonly locked = signal(false);

  readonly title = computed(() => {
    const name = this.spot()?.profiles?.username;
    return name ?? 'Guess';
  });

  readonly isOpen = isOpen;
  readonly timeLeft = timeLeft;

  constructor() {
    addIcons({ timeOutline, bulbOutline, expandOutline, contractOutline, alertCircleOutline, lockClosedOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    try {
      const spot = await this.spots.getSpot(this.id());
      // Own photo or already guessed → go straight to the results
      if (spot.creator_id === this.auth.userId() || (await this.spots.hasGuessed(spot.id))) {
        await this.router.navigate(['/spot', spot.id, 'result'], { replaceUrl: true });
        return;
      }
      this.spot.set(spot);
      if (!(await this.spots.postedToday())) {
        this.locked.set(true);
        return;
      }
      this.locked.set(false);
      this.photoUrl.set(await this.spots.photoUrl(spot.photo_path));
      // Start the map at the user's position if available, otherwise Switzerland
      this.start.set(await this.photos.currentPosition().catch(() => null));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.ready.set(true);
    }
  }

  clearGuess(): void {
    this.picker()?.clear();
    this.guess.set(null);
  }

  /** Submitting is final, so ask first (ISO 9241-110 error tolerance) */
  async confirmSubmit(): Promise<void> {
    if (!this.guess()) return;
    const alert = await this.alerts.create({
      header: 'Submit your guess?',
      message: 'You can’t change it afterwards.',
      buttons: [
        { text: 'Keep editing', role: 'cancel' },
        { text: 'Submit', role: 'confirm', handler: () => void this.submit() },
      ],
    });
    await alert.present();
  }

  private async submit(): Promise<void> {
    const g = this.guess();
    const spot = this.spot();
    if (!g || !spot) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.spots.submitGuess(spot.id, g);
      await Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => undefined);
      await this.router.navigate(['/spot', spot.id, 'result'], { replaceUrl: true });
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
