import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Share } from '@capacitor/share';
import {
  ActionSheetController,
  AlertController,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
  ToastController,
  type ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline, copyOutline, imagesOutline, menuOutline, peopleOutline } from 'ionicons/icons';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { HowItWorksComponent } from '../../components/how-it-works/how-it-works.component';
import { APP_NAME, formatDistance, isOpen, plural } from '../../core/format';
import type { MySpot, Stats } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { AuthService } from '../../services/auth.service';
import { FriendService } from '../../services/friend.service';
import { ReminderService } from '../../services/reminder.service';
import { SpotService } from '../../services/spot.service';

@Component({
  selector: 'app-profile',
  templateUrl: 'profile.page.html',
  styleUrls: ['profile.page.scss'],
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonModal,
    EmptyStateComponent,
    HowItWorksComponent,
  ],
})
export class ProfilePage implements ViewWillEnter {
  private readonly auth = inject(AuthService);
  private readonly friendsApi = inject(FriendService);
  private readonly spots = inject(SpotService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);
  private readonly sheets = inject(ActionSheetController);
  private readonly reminders = inject(ReminderService);

  readonly profile = this.auth.profile;
  readonly stats = signal<Stats | null>(null);
  readonly friendCount = signal(0);
  readonly pending = this.friendsApi.pendingCount;
  readonly photos = signal<MySpot[]>([]);
  readonly urls = signal<Record<string, string>>({});
  readonly loaded = signal(false);
  readonly helpOpen = signal(false);

  readonly facts = computed(() => {
    const s = this.stats();
    if (!s) return [];
    return [
      { value: String(s.streak), label: 'day streak' },
      { value: String(s.podiums), label: 'top 3' },
      { value: String(s.guesses), label: 'guesses' },
      { value: s.avg_distance === null ? '–' : formatDistance(s.avg_distance), label: 'avg. distance' },
    ];
  });

  readonly isOpen = isOpen;
  readonly plural = plural;

  constructor() {
    addIcons({ menuOutline, copyOutline, peopleOutline, imagesOutline, cameraOutline });
  }

  ionViewWillEnter(): void {
    void this.load();
  }

  async openMenu(): Promise<void> {
    const sheet = await this.sheets.create({
      buttons: [
        { text: 'Settings', handler: () => void this.router.navigateByUrl('/settings') },
        { text: 'How it works', handler: () => this.helpOpen.set(true) },
        { text: 'Log out', role: 'destructive', handler: () => void this.confirmLogout() },
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  async copyCode(): Promise<void> {
    const code = this.profile()?.friend_code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      await this.notify('Friend code copied');
    } catch {
      await this.notify('Couldn’t copy. Select the code and copy it by hand.', 'danger');
    }
  }

  async shareCode(): Promise<void> {
    const p = this.profile();
    if (!p) return;
    const text = `Play “${APP_NAME}” with me! Add me as a friend: ${p.username} (code ${p.friend_code})`;
    try {
      await Share.share({ title: APP_NAME, text });
    } catch {
      // Sharing not available (e.g. desktop browser) → copy instead
      await navigator.clipboard?.writeText(text).catch(() => undefined);
      await this.notify('Invitation copied');
    }
  }

  private async confirmLogout(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Log out?',
      message: 'You can log back in any time with your email and password.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Log out', role: 'destructive', handler: () => void this.logout() },
      ],
    });
    await alert.present();
  }

  private async logout(): Promise<void> {
    // No reminders for a logged-out user
    await this.reminders.cancel();
    await this.auth.signOut();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private async load(): Promise<void> {
    try {
      if (!this.profile()) await this.auth.loadProfile();
      const [friendships, stats, photos] = await Promise.all([
        this.friendsApi.list(),
        this.auth.stats(),
        this.spots.getMySpots(),
      ]);
      this.friendCount.set(friendships.filter((f) => f.status === 'accepted').length);
      this.stats.set(stats);
      this.photos.set(photos);
      if (photos.length) this.urls.set(await this.spots.photoUrls(photos.map((p) => p.photo_path)));
    } catch (e) {
      await this.notify(errorMessage(e), 'danger');
    } finally {
      this.loaded.set(true);
    }
  }

  private async notify(message: string, color: 'light' | 'danger' = 'light'): Promise<void> {
    const t = await this.toast.create({ message, color, duration: 2200, position: 'top' });
    await t.present();
  }
}
