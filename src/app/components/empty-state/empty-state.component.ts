import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

/**
 * Consistent empty/error state: says what is (not) here and what to do next
 * (ISO 9241-110 self-descriptiveness and suitability for the task).
 */
@Component({
  selector: 'app-empty-state',
  imports: [IonIcon],
  template: `
    <div class="empty" [class.error]="tone() === 'error'">
      <div class="icon"><ion-icon [name]="icon()" aria-hidden="true"></ion-icon></div>
      <h2>{{ heading() }}</h2>
      @if (text()) {
        <p>{{ text() }}</p>
      }
      <div class="actions"><ng-content></ng-content></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .empty {
      max-width: 320px;
      margin: 0 auto;
      padding: 12vh 16px 0;
      text-align: center;
    }
    .icon {
      width: 76px;
      height: 76px;
      margin: 0 auto 18px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      border: 2px solid currentColor;
      font-size: 36px;
    }
    .error .icon {
      color: var(--ion-color-danger);
    }
    h2 {
      margin: 0 0 6px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    p {
      margin: 0 0 22px;
      color: var(--app-muted);
      font-size: 15px;
      line-height: 1.45;
    }
    .actions {
      display: grid;
      gap: 6px;
    }
  `,
})
export class EmptyStateComponent {
  readonly icon = input.required<string>();
  readonly heading = input.required<string>();
  readonly text = input('');
  readonly tone = input<'neutral' | 'error'>('neutral');
}
