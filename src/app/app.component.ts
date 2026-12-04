import { Component, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { IonApp, IonIcon, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cloudOfflineOutline } from 'ionicons/icons';

import { NetworkService } from './services/network.service';
import { SettingsService } from './services/settings.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [IonApp, IonRouterOutlet, IonIcon],
})
export class AppComponent {
  private readonly settings = inject(SettingsService);
  readonly network = inject(NetworkService);

  constructor() {
    addIcons({ cloudOfflineOutline });
    void this.start();
  }

  private async start(): Promise<void> {
    await Promise.all([this.settings.load(), this.network.start()]);
    if (Capacitor.isNativePlatform()) await SplashScreen.hide().catch(() => undefined);
  }
}
