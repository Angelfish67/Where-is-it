import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';

import { logAndIgnore } from '../core/errors';

export type Theme = 'dark' | 'light';

const THEME_KEY = 'theme';
const REMINDER_KEY = 'reminder';
const SHAKE_KEY = 'shake';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  readonly theme = signal<Theme>('dark');
  readonly reminder = signal(false);
  readonly shake = signal(true);

  async load(): Promise<void> {
    const [theme, reminder, shake] = await Promise.all([
      Preferences.get({ key: THEME_KEY }),
      Preferences.get({ key: REMINDER_KEY }),
      Preferences.get({ key: SHAKE_KEY }),
    ]);
    this.theme.set(theme.value === 'light' ? 'light' : 'dark');
    this.reminder.set(reminder.value === 'on');
    this.shake.set(shake.value !== 'off');
    await this.applyTheme();
  }

  async setTheme(theme: Theme): Promise<void> {
    this.theme.set(theme);
    await this.applyTheme();
    await Preferences.set({ key: THEME_KEY, value: theme });
  }

  async setReminder(on: boolean): Promise<void> {
    this.reminder.set(on);
    await Preferences.set({ key: REMINDER_KEY, value: on ? 'on' : 'off' });
  }

  async setShake(on: boolean): Promise<void> {
    this.shake.set(on);
    await Preferences.set({ key: SHAKE_KEY, value: on ? 'on' : 'off' });
  }

  private async applyTheme(): Promise<void> {
    const dark = this.theme() === 'dark';
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#ffffff');
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', dark ? 'dark' : 'light');
    if (Capacitor.isNativePlatform()) {
      await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(logAndIgnore('Status bar'));
      await StatusBar.setBackgroundColor({ color: dark ? '#000000' : '#ffffff' }).catch(logAndIgnore('Status bar'));
    }
  }
}
