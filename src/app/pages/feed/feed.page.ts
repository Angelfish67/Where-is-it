import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonSpinner, type ViewWillEnter } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  bulbOutline,
  cameraOutline,
  checkmarkDoneOutline,
  cloudOfflineOutline,
  lockClosed,
  peopleOutline,
  personAddOutline,
  trophyOutline,
} from 'ionicons/icons';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { HowItWorksComponent } from '../../components/how-it-works/how-it-works.component';
import { APP_NAME, formatPoints, isOpen, medal, ordinal, plural, timeAgo, timeLeft } from '../../core/format';
import type { FeedSpot } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { FriendService } from '../../services/friend.service';
import { SpotService } from '../../services/spot.service';

const ONBOARDING_KEY = 'onboarding-dismissed';

@Component({
  selector: 'app-feed',
  templateUrl: 'feed.page.html',
  styleUrls: ['feed.page.scss'],
  imports: [RouterLink, IonContent, IonButton, IonIcon, IonSpinner, EmptyStateComponent, HowItWorksComponent],
})
export class FeedPage implements ViewWillEnter {
  private readonly spots = inject(SpotService);
  private readonly friends = inject(FriendService);

  readonly appName = APP_NAME;
  readonly items = signal<FeedSpot[]>([]);
  readonly urls = signal<Record<string, string>>({});
  readonly loading = signal(true);
  readonly error = signal('');
  readonly filter = signal<'todo' | 'done'>('todo');
  readonly showOnboarding = signal(!this.readFlag(ONBOARDING_KEY));
  /** Friends' photos stay locked until you have posted your own photo today */
  readonly postedToday = signal(true);
  /** Index of the photo currently on screen */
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
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // storage unavailable – the intro simply shows again next time
    }
  }

  private readFlag(key: string): boolean {
    try {
      return localStorage.getItem(key) === '1';
    } catch {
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
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
}
