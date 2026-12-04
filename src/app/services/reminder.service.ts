import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

import { SettingsService } from './settings.service';

/** Reminder time (local time of the device) */
const HOUR = 18;
/** How many days ahead reminders are planned */
const DAYS = 7;
/** Notification ids 101–107: one per day */
const FIRST_ID = 101;
const TEST_ID = 99;

/**
 * Daily reminder "Post today's photo" (device interface: notifications).
 * Instead of one repeating notification, the next 7 days are planned one by one,
 * so today's reminder can be skipped once the photo is posted.
 */
@Injectable({ providedIn: 'root' })
export class ReminderService {
  private readonly settings = inject(SettingsService);

  /** Scheduled reminders work in the Android app. In the browser they only fire while the tab is open. */
  readonly native = Capacitor.isNativePlatform();

  /** Asks for permission. Returns false if the user (or the browser) refuses. */
  async allow(): Promise<boolean> {
    try {
      let { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions());
      return display === 'granted';
    } catch {
      return false;
    }
  }

  /** Turns the daily reminder on or off. Returns false if notifications are not allowed. */
  async setEnabled(on: boolean, postedToday: boolean): Promise<boolean> {
    if (on && !(await this.allow())) return false;
    await this.settings.setReminder(on);
    if (on) await this.plan(postedToday);
    else await this.cancel();
    return true;
  }

  /** Plans the reminders for the next days again. Call at start and after posting. */
  async refresh(postedToday: boolean): Promise<void> {
    if (!this.settings.reminder()) return;
    const { display } = await LocalNotifications.checkPermissions().catch(() => ({ display: 'denied' }));
    if (display !== 'granted') return;
    await this.plan(postedToday);
  }

  /** Shows a notification right now, to try it out. */
  async sendTest(): Promise<boolean> {
    if (!(await this.allow())) return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_ID,
          title: 'Where’s That?',
          body: 'Notifications are on. We’ll remind you to post your daily photo.',
          schedule: { at: new Date(Date.now() + 1000) },
        },
      ],
    });
    return true;
  }

  async cancel(): Promise<void> {
    const notifications = Array.from({ length: DAYS }, (_, i) => ({ id: FIRST_ID + i }));
    await LocalNotifications.cancel({ notifications }).catch(() => undefined);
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
    // In the browser, only today's reminder is kept (it needs the open tab)
    const list = this.native ? notifications : notifications.slice(0, 1);
    if (list.length) await LocalNotifications.schedule({ notifications: list });
  }
}
