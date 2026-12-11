import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonProgressBar,
  IonSpinner,
  IonTitle,
  IonToolbar,
  type ViewDidLeave,
  type ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline, helpCircleOutline, trashOutline } from 'ionicons/icons';

import { AvatarComponent } from '../../components/avatar/avatar.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { ResultMapComponent } from '../../components/result-map/result-map.component';
import { logError } from '../../core/errors';
import { MAX_POINTS, formatDistance, formatPoints, isOpen, medal, ordinal, timeLeft, verdict } from '../../core/format';
import type { LatLng, LeaderboardEntry, Spot } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { AuthService } from '../../services/auth.service';
import { SpotService } from '../../services/spot.service';

@Component({
  selector: 'app-result',
  templateUrl: 'result.page.html',
  styleUrls: ['result.page.scss'],
  imports: [
    RouterLink,
    AvatarComponent,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonProgressBar,
    IonSpinner,
    ResultMapComponent,
    EmptyStateComponent,
  ],
})
export class ResultPage implements ViewWillEnter, ViewDidLeave {
  readonly id = input.required<string>();

  private readonly spots = inject(SpotService);
  private readonly auth = inject(AuthService);
  private readonly alerts = inject(AlertController);
  private readonly router = inject(Router);

  readonly myId = this.auth.userId;
  readonly spot = signal<Spot | null>(null);
  readonly photoUrl = signal('');
  readonly solution = signal<LatLng | null>(null);
  readonly board = signal<LeaderboardEntry[]>([]);
  readonly ready = signal(false);
  readonly error = signal('');
  readonly showRules = signal(false);

  readonly isCreator = computed(() => this.spot()?.creator_id === this.myId());
  readonly me = computed(() => this.board().find((e) => e.user_id === this.myId()) ?? null);
  readonly creatorName = computed(() => this.spot()?.profiles?.username ?? 'Friend');

  readonly MAX_POINTS = MAX_POINTS;
  readonly formatDistance = formatDistance;
  readonly formatPoints = formatPoints;
  readonly medal = medal;
  readonly ordinal = ordinal;
  readonly verdict = verdict;
  readonly isOpen = isOpen;
  readonly timeLeft = timeLeft;

  private unwatch?: () => void;
  private left = false;

  constructor() {
    addIcons({ helpCircleOutline, trashOutline, alertCircleOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.left = false;
    try {
      const spot = await this.spots.getSpot(this.id());
      this.spot.set(spot);
      const [url, solution] = await Promise.all([
        this.spots.photoUrl(spot.photo_path),
        this.spots.getSolution(spot.id),
      ]);
      this.photoUrl.set(url);
      this.solution.set(solution);
      await this.loadBoard();
      if (this.left) return;
      this.unwatch = this.spots.watchGuesses(spot.id, () => {
        this.loadBoard().catch((e: unknown) => logError('Leaderboard refresh', e));
      });
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.ready.set(true);
    }
  }

  ionViewDidLeave(): void {
    this.left = true;
    this.unwatch?.();
    this.unwatch = undefined;
  }

  async confirmDelete(): Promise<void> {
    const spot = this.spot();
    if (!spot) return;
    const alert = await this.alerts.create({
      header: 'Delete this photo?',
      message: 'The photo and all guesses on it will be deleted permanently.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          role: 'destructive',
          handler: async () => {
            try {
              await this.spots.deleteSpot(spot.id, spot.photo_path);
              await this.router.navigateByUrl('/tabs/profile', { replaceUrl: true });
            } catch (e) {
              this.error.set(errorMessage(e));
            }
          },
        },
      ],
    });
    await alert.present();
  }

  private async loadBoard(): Promise<void> {
    this.board.set(await this.spots.getLeaderboard(this.id()));
  }
}
