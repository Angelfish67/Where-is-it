import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { StatusBar, Style } from '@capacitor/status-bar';

export type Theme = 'dark' | 'light';

const THEME_KEY = 'theme';
const REMINDER_KEY = 'reminder';

/**
 * Settings stored on the device (device interface: local data storage).
 * Uses Capacitor Preferences: SharedPreferences on Android, localStorage in the browser/PWA.
 */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  /** Manual dark mode: the user picks it in Settings. Dark is the default. */
  readonly theme = signal<Theme>('dark');
  /** Daily reminder to post a photo */
  readonly reminder = signal(false);

  /** Reads the stored settings and applies the theme. Called once at app start. */
  async load(): Promise<void> {
    const [theme, reminder] = await Promise.all([
      Preferences.get({ key: THEME_KEY }),
      Preferences.get({ key: REMINDER_KEY }),
    ]);
    this.theme.set(theme.value === 'light' ? 'light' : 'dark');
    this.reminder.set(reminder.value === 'on');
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

  private async applyTheme(): Promise<void> {
    const dark = this.theme() === 'dark';
    // Ionic's class-based dark palette (see src/theme/variables.scss)
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#ffffff');
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', dark ? 'dark' : 'light');
    if (Capacitor.isNativePlatform()) {
      // Style.Dark = light text for a dark background
      await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => undefined);
      await StatusBar.setBackgroundColor({ color: dark ? '#000000' : '#ffffff' }).catch(() => undefined);
    }
  }
}
