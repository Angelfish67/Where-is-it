import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { SplashScreen } from '@capacitor/splash-screen';
import { IonApp, IonIcon, IonRouterOutlet } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cloudOfflineOutline } from 'ionicons/icons';

import { logAndIgnore } from './core/errors';
import { NetworkService } from './services/network.service';
import { SettingsService } from './services/settings.service';
import { ShakeService } from './services/shake.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [IonApp, IonRouterOutlet, IonIcon],
})
export class AppComponent {
  private readonly settings = inject(SettingsService);
  readonly network = inject(NetworkService);
  private readonly shake = inject(ShakeService);
  private readonly router = inject(Router);

  constructor() {
    addIcons({ cloudOfflineOutline });
    void this.start();

    void this.shake.start();
    this.shake.shaken.subscribe(() => {
      const url = this.router.url;
      if (!url.startsWith('/tabs') || url.startsWith('/tabs/post')) return;
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(logAndIgnore('Haptics'));
      void this.router.navigateByUrl('/discover');
    });
  }

  private async start(): Promise<void> {
    await Promise.all([this.settings.load(), this.network.start()]);
    if (Capacitor.isNativePlatform()) await SplashScreen.hide().catch(logAndIgnore('Splash screen'));
  }
}
