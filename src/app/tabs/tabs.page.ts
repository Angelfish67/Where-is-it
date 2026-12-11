import { Component, inject } from '@angular/core';
import { IonBadge, IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, compass, personCircle } from 'ionicons/icons';

import { logError } from '../core/errors';
import { FriendService } from '../services/friend.service';
import { ReminderService } from '../services/reminder.service';
import { SpotService } from '../services/spot.service';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss'],
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge],
})
export class TabsPage {
  private readonly friends = inject(FriendService);
  private readonly spots = inject(SpotService);
  private readonly reminders = inject(ReminderService);
  readonly pending = this.friends.pendingCount;

  constructor() {
    addIcons({ compass, add, personCircle });
    void this.friends.refreshPendingCount();
    void this.planReminders();
  }

  private async planReminders(): Promise<void> {
    try {
      await this.reminders.refresh(await this.spots.postedToday());
    } catch (e) {
      logError('Reminder', e);
    }
  }
}
