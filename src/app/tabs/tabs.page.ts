import { Component, inject } from '@angular/core';
import { IonBadge, IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, compass, personCircle } from 'ionicons/icons';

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
  /** Open friend requests, shown as a badge on the Profile tab */
  readonly pending = this.friends.pendingCount;

  constructor() {
    addIcons({ compass, add, personCircle });
    void this.friends.refreshPendingCount();
    void this.planReminders();
  }

  /** Re-plans the daily reminders once the user is logged in */
  private async planReminders(): Promise<void> {
    try {
      await this.reminders.refresh(await this.spots.postedToday());
    } catch {
      // Not critical: reminders are planned again on the next start
    }
  }
}
