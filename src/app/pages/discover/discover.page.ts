import { Component, inject, signal } from '@angular/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
  type ViewWillEnter,
  type ViewWillLeave,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { phonePortraitOutline, shuffle } from 'ionicons/icons';
import type { Subscription } from 'rxjs';

import { logAndIgnore } from '../../core/errors';
import { SettingsService } from '../../services/settings.service';
import { ShakeService } from '../../services/shake.service';

export const SUGGESTED_ARTIST = 'Pendown';

@Component({
  selector: 'app-discover',
  templateUrl: 'discover.page.html',
  styleUrls: ['discover.page.scss'],
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonButton, IonIcon],
})
export class DiscoverPage implements ViewWillEnter, ViewWillLeave {
  private readonly shake = inject(ShakeService);

  readonly artist = SUGGESTED_ARTIST;
  readonly shakeOn = inject(SettingsService).shake;
  readonly round = signal(0);
  readonly shook = signal(false);

  private sub: Subscription | null = null;

  constructor() {
    addIcons({ shuffle, phonePortraitOutline });
  }

  ionViewWillEnter(): void {
    this.sub = this.shake.shaken.subscribe(() => void this.suggest(true));
  }

  ionViewWillLeave(): void {
    this.sub?.unsubscribe();
    this.sub = null;
  }

  async tapNext(): Promise<void> {
    await this.shake.requestPermission();
    await this.suggest(false);
  }

  async suggest(fromShake: boolean): Promise<void> {
    this.shook.set(fromShake);
    this.round.update((r) => r + 1);
    if (fromShake) await Haptics.impact({ style: ImpactStyle.Medium }).catch(logAndIgnore('Haptics'));
  }
}
