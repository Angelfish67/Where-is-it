import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

import { logAndIgnore, logError } from '../core/errors';

import { SettingsService } from './settings.service';

const HOUR = 18;
const DAYS = 7;
const FIRST_ID = 101;
const TEST_ID = 99;

@Injectable({ providedIn: 'root' })
export class ReminderService {
  private readonly settings = inject(SettingsService);

  readonly native = Capacitor.isNativePlatform();

  async allow(): Promise<boolean> {
    try {
      let { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions());
      return display === 'granted';
    } catch (e) {
      logError('Notification permission', e);
      return false;
    }
  }

  async setEnabled(on: boolean, postedToday: boolean): Promise<boolean> {
    if (on && !(await this.allow())) return false;
    await this.settings.setReminder(on);
    if (on) await this.plan(postedToday);
    else await this.cancel();
    return true;
  }

  async refresh(postedToday: boolean): Promise<void> {
    if (!this.settings.reminder()) return;
    const { display } = await LocalNotifications.checkPermissions().catch((e: unknown) => {
      logError('Notification permission', e);
      return { display: 'denied' };
    });
    if (display !== 'granted') return;
    await this.plan(postedToday);
  }

  async sendTest(): Promise<boolean> {
    if (!(await this.allow())) return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_ID,
          title: 'Daily Spot',
          body: 'Notifications are on. We’ll remind you to post your daily photo.',
          schedule: { at: new Date(Date.now() + 1000) },
        },
      ],
    });
    return true;
  }

  async cancel(): Promise<void> {
    const notifications = Array.from({ length: DAYS }, (_, i) => ({ id: FIRST_ID + i }));
    await LocalNotifications.cancel({ notifications }).catch(logAndIgnore('Cancel reminders'));
  }

  private async plan(postedToday: boolean): Promise<void> {
    await this.cancel();
    const now = new Date();
    const notifications = [];
    for (let day = 0; day < DAYS; day++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, HOUR, 0, 0);
      if (at <= now) continue;
      if (day === 0 && postedToday) continue;
      notifications.push({
        id: FIRST_ID + day,
        title: 'Time for today’s photo',
        body: 'Post yours to unlock what your friends posted.',
        schedule: { at, allowWhileIdle: true },
      });
    }
    const list = this.native ? notifications : notifications.slice(0, 1);
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  }
}
