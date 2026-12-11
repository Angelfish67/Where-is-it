import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
  type ViewWillEnter,
} from '@ionic/angular';

import { AvatarComponent } from '../../components/avatar/avatar.component';
import type { Friendship } from '../../core/models';
import { errorMessage } from '../../core/supabase';
import { AuthService } from '../../services/auth.service';
import { FriendService } from '../../services/friend.service';

@Component({
  selector: 'app-friends',
  templateUrl: 'friends.page.html',
  styleUrls: ['friends.page.scss'],
  imports: [
    FormsModule,
    AvatarComponent,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonInput,
    IonButton,
    IonSpinner,
  ],
})
export class FriendsPage implements ViewWillEnter {
  private readonly auth = inject(AuthService);
  private readonly friendsApi = inject(FriendService);
  private readonly toast = inject(ToastController);
  private readonly alerts = inject(AlertController);

  readonly profile = this.auth.profile;
  readonly friendships = signal<Friendship[]>([]);
  readonly loaded = signal(false);
  readonly adding = signal(false);
  readonly addError = signal('');

  readonly incoming = computed(() => this.friendships().filter((f) => f.status === 'pending' && f.incoming));
  readonly outgoing = computed(() => this.friendships().filter((f) => f.status === 'pending' && !f.incoming));
  readonly friends = computed(() => this.friendships().filter((f) => f.status === 'accepted'));

  query = '';

  ionViewWillEnter(): void {
    void this.load();
  }

  async addFriend(): Promise<void> {
    this.addError.set('');
    if (!this.query.trim()) {
      this.addError.set('Enter a username or friend code.');
      return;
    }
    this.adding.set(true);
    try {
      const msg = await this.friendsApi.request(this.query);
      this.query = '';
      await this.notify(msg);
      await this.load();
    } catch (e) {
      this.addError.set(errorMessage(e));
    } finally {
      this.adding.set(false);
    }
  }

  async accept(f: Friendship): Promise<void> {
    await this.run(() => this.friendsApi.accept(f.id), `You and ${f.otherName} are now friends`);
  }

  async decline(f: Friendship): Promise<void> {
    await this.run(() => this.friendsApi.remove(f.id), 'Request declined');
  }

  async cancelRequest(f: Friendship): Promise<void> {
    await this.run(() => this.friendsApi.remove(f.id), 'Request withdrawn');
  }

  async unfriend(f: Friendship): Promise<void> {
    const alert = await this.alerts.create({
      header: `Remove ${f.otherName}?`,
      message: 'You won’t see each other’s photos any more. You can add each other again later.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Remove',
          role: 'destructive',
          handler: () => void this.run(() => this.friendsApi.remove(f.id), `${f.otherName} removed`),
        },
      ],
    });
    await alert.present();
  }

  private async load(): Promise<void> {
    try {
      if (!this.profile()) await this.auth.loadProfile();
      this.friendships.set(await this.friendsApi.list());
    } catch (e) {
      await this.notify(errorMessage(e), 'danger');
    } finally {
      this.loaded.set(true);
    }
  }

  private async run(action: () => Promise<void>, success: string): Promise<void> {
    try {
      await action();
      await this.notify(success);
      await this.load();
    } catch (e) {
      await this.notify(errorMessage(e), 'danger');
    }
  }

  private async notify(message: string, color: 'light' | 'danger' = 'light'): Promise<void> {
    const t = await this.toast.create({ message, color, duration: 2200, position: 'top' });
    await t.present();
  }
}
