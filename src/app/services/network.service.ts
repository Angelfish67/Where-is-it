import { Injectable, signal } from '@angular/core';
import { type ConnectionType, Network } from '@capacitor/network';

import { logError } from '../core/errors';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  readonly online = signal(true);
  readonly type = signal<ConnectionType>('unknown');

  async start(): Promise<void> {
    try {
      const status = await Network.getStatus();
      this.online.set(status.connected);
      this.type.set(status.connectionType);
      await Network.addListener('networkStatusChange', (s) => {
        this.online.set(s.connected);
        this.type.set(s.connectionType);
      });
    } catch (e) {
      logError('Network status', e);
      this.online.set(navigator.onLine);
      window.addEventListener('online', () => this.online.set(true));
      window.addEventListener('offline', () => this.online.set(false));
    }
  }
}
