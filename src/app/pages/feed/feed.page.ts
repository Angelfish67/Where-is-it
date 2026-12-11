import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { IonButton, IonContent, IonIcon, IonSpinner, ToastController, type ViewWillEnter } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  bulbOutline,
  cameraOutline,
  checkmarkDoneOutline,
  cloudOfflineOutline,
  imagesOutline,
  lockClosed,
  musicalNotesOutline,
  peopleOutline,
  personAddOutline,
  trophyOutline,
} from 'ionicons/icons';

import { AvatarComponent } from '../../components/avatar/avatar.component';
import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { HowItWorksComponent } from '../../components/how-it-works/how-it-works.component';
import { logError } from '../../core/errors';
import { APP_NAME, formatPoints, isOpen, medal, ordinal, plural, timeAgo, timeLeft } from '../../core/format';
import type { FeedSpot } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { FriendService } from '../../services/friend.service';
import { SettingsService } from '../../services/settings.service';
import { SpotService } from '../../services/spot.service';

const ONBOARDING_KEY = 'onboarding-dismissed';
const SHAKE_TIP_KEY = 'shake-tip-seen';

@Component({
  selector: 'app-feed',
  templateUrl: 'feed.page.html',
  styleUrls: ['feed.page.scss'],
  imports: [
    RouterLink,
    IonContent,
    IonButton,
    IonIcon,
    IonSpinner,
    AvatarComponent,
    EmptyStateComponent,
    HowItWorksComponent,
  ],
})
export class FeedPage implements ViewWillEnter {
  private readonly spots = inject(SpotService);
  private readonly friends = inject(FriendService);
  private readonly settings = inject(SettingsService);
  private readonly toast = inject(ToastController);

  readonly appName = APP_NAME;
  readonly items = signal<FeedSpot[]>([]);
  readonly urls = signal<Record<string, string>>({});
  readonly loading = signal(true);
  readonly error = signal('');
  readonly filter = signal<'todo' | 'done'>('todo');
  readonly showOnboarding = signal(!this.readFlag(ONBOARDING_KEY));
  readonly postedToday = signal(true);
  readonly hasFriends = signal(false);
  readonly current = signal(0);
  readonly pending = this.friends.pendingCount;

  readonly todo = computed(() => this.items().filter((s) => s.my_points === null && isOpen(s.expires_at)));
  readonly done = computed(() => this.items().filter((s) => s.my_points !== null || !isOpen(s.expires_at)));
  readonly visible = computed(() => (this.filter() === 'todo' ? this.todo() : this.done()));
  readonly locked = computed(() => !this.postedToday());

  readonly isOpen = isOpen;
  readonly timeLeft = timeLeft;
  readonly timeAgo = timeAgo;
  readonly formatPoints = formatPoints;
  readonly medal = medal;
  readonly ordinal = ordinal;
  readonly plural = plural;

  constructor() {
    addIcons({
      peopleOutline,
      bulbOutline,
      trophyOutline,
      personAddOutline,
      cameraOutline,
      checkmarkDoneOutline,
      cloudOfflineOutline,
      lockClosed,
      musicalNotesOutline,
      imagesOutline,
    });
  }

  ionViewWillEnter(): void {
    void this.load();
    void this.friends.refreshPendingCount();
  }

  retry(): void {
    this.loading.set(true);
    void this.load();
  }

  setFilter(value: 'todo' | 'done'): void {
    this.filter.set(value);
    this.current.set(0);
  }

  onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (el.clientHeight) this.current.set(Math.round(el.scrollTop / el.clientHeight));
  }

  dismissOnboarding(): void {
    this.showOnboarding.set(false);
    this.setFlag(ONBOARDING_KEY);
    void this.showShakeTip();
  }

  private async showShakeTip(): Promise<void> {
    const touch = Capacitor.isNativePlatform() || navigator.maxTouchPoints > 0;
    if (this.showOnboarding() || this.readFlag(SHAKE_TIP_KEY) || !this.settings.shake() || !touch) return;
    this.setFlag(SHAKE_TIP_KEY);
    const tip = await this.toast.create({
      message: 'Tip: shake your phone (or tap ♪) to discover an artist. You can turn this off in Settings.',
      position: 'top',
      buttons: [{ text: 'Got it', role: 'cancel' }],
    });
    await tip.present();
  }

  private setFlag(key: string): void {
    try {
      localStorage.setItem(key, '1');
    } catch (e) {
      logError('Local storage', e);
    }
  }

  private readFlag(key: string): boolean {
    try {
      return localStorage.getItem(key) === '1';
    } catch (e) {
      logError('Local storage', e);
      return false;
    }
  }

  private async load(): Promise<void> {
    this.error.set('');
    try {
      const [items, posted] = await Promise.all([this.spots.getFeed(), this.spots.postedToday()]);
      this.items.set(items);
      this.postedToday.set(posted);
      if (items.length) this.urls.set(await this.spots.photoUrls(items.map((i) => i.photo_path)));
      else this.hasFriends.set((await this.friends.list()).some((f) => f.status === 'accepted'));
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
    void this.showShakeTip();
  }
}
