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
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
  type ViewWillEnter,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline, copyOutline, imagesOutline, menuOutline, peopleOutline } from 'ionicons/icons';

import { AvatarComponent } from '../../components/avatar/avatar.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { HowItWorksComponent } from '../../components/how-it-works/how-it-works.component';
import { logError } from '../../core/errors';
import { APP_NAME, formatDistance, isOpen, noun, plural } from '../../core/format';
import type { Friendship, MySpot, Stats } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { AuthService } from '../../services/auth.service';
import { FriendService } from '../../services/friend.service';
import { PhotoService } from '../../services/photo.service';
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
    IonSpinner,
    AvatarComponent,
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
  private readonly photo = inject(PhotoService);

  readonly profile = this.auth.profile;
  readonly stats = signal<Stats | null>(null);
  readonly friends = signal<Friendship[]>([]);
  readonly friendCount = computed(() => this.friends().length);
  readonly pending = this.friendsApi.pendingCount;
  readonly photos = signal<MySpot[]>([]);
  readonly urls = signal<Record<string, string>>({});
  readonly loaded = signal(false);
  readonly helpOpen = signal(false);
  readonly avatarBusy = signal(false);

  readonly facts = computed(() => {
    const s = this.stats();
    if (!s) return [];
    return [
      { value: String(s.streak), label: 'day streak' },
      { value: String(s.podiums), label: 'top 3' },
      { value: String(s.guesses), label: noun(s.guesses, 'guess', 'guesses') },
      { value: s.avg_distance === null ? '–' : formatDistance(s.avg_distance), label: 'avg. distance' },
    ];
  });

  readonly isOpen = isOpen;
  readonly plural = plural;
  readonly noun = noun;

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

  async editAvatar(): Promise<void> {
    if (!this.profile()?.avatar_path) return this.pickAvatar();
    const sheet = await this.sheets.create({
      header: 'Profile picture',
      buttons: [
        { text: 'Choose new picture', handler: () => void this.pickAvatar() },
        { text: 'Remove picture', role: 'destructive', handler: () => void this.removeAvatar() },
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  private async pickAvatar(): Promise<void> {
    try {
      const picked = await this.photo.capture({ maxSize: 512, square: true, header: 'Profile picture' });
      if (!picked) return;
      URL.revokeObjectURL(picked.previewUrl);
      this.avatarBusy.set(true);
      await this.auth.setAvatar(picked.blob);
      await this.notify('Profile picture saved');
    } catch (e) {
      if (/cancel/i.test(String((e as Error)?.message))) return;
      await this.notify(errorMessage(e), 'danger');
    } finally {
      this.avatarBusy.set(false);
    }
  }

  private async removeAvatar(): Promise<void> {
    try {
      this.avatarBusy.set(true);
      await this.auth.removeAvatar();
      await this.notify('Profile picture removed');
    } catch (e) {
      await this.notify(errorMessage(e), 'danger');
    } finally {
      this.avatarBusy.set(false);
    }
  }

  async copyCode(): Promise<void> {
    const code = this.profile()?.friend_code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      await this.notify('Friend code copied');
    } catch (e) {
      logError('Copy friend code', e);
      await this.notify('Couldn’t copy. Select the code and copy it by hand.', 'danger');
    }
  }

  async shareCode(): Promise<void> {
    const p = this.profile();
    if (!p) return;
    const text = `Play “${APP_NAME}” with me! Add me as a friend: ${p.username} (code ${p.friend_code})`;
    try {
      await Share.share({ title: APP_NAME, text });
      return;
    } catch (e) {
      if (e instanceof Error && /cancel/i.test(e.message)) return;
      logError('Share', e);
    }
    try {
      await navigator.clipboard.writeText(text);
      await this.notify('Sharing isn’t available here, so the invitation was copied.');
    } catch (e) {
      logError('Copy invitation', e);
      await this.notify('Couldn’t share or copy the invitation. Your code is ' + p.friend_code + '.', 'danger');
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
      this.friends.set(
        friendships.filter((f) => f.status === 'accepted').sort((a, b) => a.otherName.localeCompare(b.otherName)),
      );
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
