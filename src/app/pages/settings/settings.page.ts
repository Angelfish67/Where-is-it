import { Component, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { moonOutline, notificationsOutline, phonePortraitOutline, sendOutline, wifiOutline } from 'ionicons/icons';

import { logError } from '../../core/errors';
import { errorMessage } from '../../core/supabase';
import { NetworkService } from '../../services/network.service';
import { ReminderService } from '../../services/reminder.service';
import { SettingsService } from '../../services/settings.service';
import { SpotService } from '../../services/spot.service';

@Component({
  selector: 'app-settings',
  templateUrl: 'settings.page.html',
  styleUrls: ['settings.page.scss'],
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonToggle, IonIcon],
})
export class SettingsPage {
  private readonly settings = inject(SettingsService);
  private readonly reminders = inject(ReminderService);
  private readonly spots = inject(SpotService);
  private readonly toast = inject(ToastController);
  readonly network = inject(NetworkService);

  readonly theme = this.settings.theme;
  readonly reminder = this.settings.reminder;
  readonly shake = this.settings.shake;
  readonly native = this.reminders.native;
  readonly busy = signal(false);

  constructor() {
    addIcons({ moonOutline, notificationsOutline, phonePortraitOutline, sendOutline, wifiOutline });
  }

  async toggleDark(on: boolean): Promise<void> {
    await this.settings.setTheme(on ? 'dark' : 'light');
  }

  async toggleShake(on: boolean): Promise<void> {
    await this.settings.setShake(on);
  }

  async toggleReminder(on: boolean, toggle?: { checked: boolean }): Promise<void> {
    this.busy.set(true);
    try {
      const posted = on
        ? await this.spots.postedToday().catch((e: unknown) => {
            logError('Posted today', e);
            return false;
          })
        : false;
      const ok = await this.reminders.setEnabled(on, posted);
      if (!ok) {
        await this.notify('Notifications are blocked. Allow them in your device settings.', 'danger');
      } else if (on) {
        await this.notify(
          posted ? 'Reminder on. Next one tomorrow at 6 pm.' : 'Reminder on. We’ll remind you at 6 pm.',
        );
      }
    } catch (e) {
      await this.notify(errorMessage(e), 'danger');
    } finally {
      this.busy.set(false);
      if (toggle) toggle.checked = this.reminder();
    }
  }

  async test(): Promise<void> {
    try {
      if (!(await this.reminders.sendTest())) {
        await this.notify('Notifications are blocked. Allow them in your device settings.', 'danger');
      }
    } catch (e) {
      logError('Test notification', e);
      await this.notify(errorMessage(e), 'danger');
    }
  }

  connectionLabel(): string {
    if (!this.network.online()) return 'Offline';
    const type = this.network.type();
    return type === 'wifi' ? 'Online · Wi-Fi' : type === 'cellular' ? 'Online · Mobile data' : 'Online';
  }

  private async notify(message: string, color: 'light' | 'danger' = 'light'): Promise<void> {
    const t = await this.toast.create({ message, color, duration: 2600, position: 'top' });
    await t.present();
  }
}
