import { TestBed } from '@angular/core/testing';

import { SettingsService } from './settings.service';

describe('SettingsService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('ion-palette-dark');
  });

  const fresh = () => {
    TestBed.resetTestingModule();
    return TestBed.inject(SettingsService);
  };

  it('starts in dark mode with shake on and the reminder off', async () => {
    const s = fresh();
    await s.load();
    expect(s.theme()).toBe('dark');
    expect(s.shake()).toBe(true);
    expect(s.reminder()).toBe(false);
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(true);
  });

  it('switches the page between light and dark', async () => {
    const s = fresh();
    await s.setTheme('light');
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(false);
    await s.setTheme('dark');
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(true);
  });

  it('keeps the choices after a restart', async () => {
    const before = fresh();
    await before.setTheme('light');
    await before.setShake(false);
    await before.setReminder(true);

    const after = fresh();
    await after.load();
    expect(after.theme()).toBe('light');
    expect(after.shake()).toBe(false);
    expect(after.reminder()).toBe(true);
    expect(document.documentElement.classList.contains('ion-palette-dark')).toBe(false);
  });

  it('can turn the reminder and shake back on', async () => {
    const s = fresh();
    await s.setReminder(true);
    await s.setReminder(false);
    await s.setShake(false);
    await s.setShake(true);

    const after = fresh();
    await after.load();
    expect(after.reminder()).toBe(false);
    expect(after.shake()).toBe(true);
  });
});
