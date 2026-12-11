import { inject, Injectable } from '@angular/core';
import { Motion } from '@capacitor/motion';
import { Subject } from 'rxjs';

import { logError } from '../core/errors';

import { SettingsService } from './settings.service';

const THRESHOLD = 14;
const COOLDOWN_MS = 1200;
const GRAVITY = 9.81;

@Injectable({ providedIn: 'root' })
export class ShakeService {
  private readonly settings = inject(SettingsService);
  readonly shaken = new Subject<void>();
  private started = false;
  private last = 0;

  async requestPermission(): Promise<boolean> {
    const dme = (globalThis as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent;
    if (typeof dme?.requestPermission !== 'function') return true;
    try {
      return (await dme.requestPermission()) === 'granted';
    } catch (e) {
      logError('Motion permission', e);
      return false;
    }
  }

  async start(): Promise<void> {
    if (this.started) return;
    this.started = true;
    await Motion.addListener('accel', (event) => {
      let force: number;
      const a = event.acceleration;
      if (a && a.x !== null && a.y !== null && a.z !== null) {
        force = Math.hypot(a.x, a.y, a.z);
      } else {
        const g = event.accelerationIncludingGravity;
        force = Math.abs(Math.hypot(g.x ?? 0, g.y ?? 0, g.z ?? 0) - GRAVITY);
      }
      const now = Date.now();
      if (this.settings.shake() && force > THRESHOLD && now - this.last > COOLDOWN_MS) {
        this.last = now;
        this.shaken.next();
      }
    });
  }
}
