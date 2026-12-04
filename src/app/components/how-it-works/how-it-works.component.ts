import { Component } from '@angular/core';

/** Three-step explanation of the game (ISO 9241-110: suitability for learning) */
@Component({
  selector: 'app-how-it-works',
  template: `
    <ol class="steps">
      @for (s of steps; track s.title; let i = $index) {
        <li>
          <span class="num" aria-hidden="true">{{ i + 1 }}</span>
          <span>
            <strong>{{ s.title }}</strong>
            <span class="text">{{ s.text }}</span>
          </span>
        </li>
      }
    </ol>
  `,
  styles: `
    .steps {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 22px;
    }
    li {
      display: flex;
      gap: 16px;
      align-items: flex-start;
    }
    .num {
      flex: none;
      width: 28px;
      font-size: 34px;
      font-weight: 900;
      font-style: italic;
      line-height: 0.9;
      color: var(--app-accent-text);
    }
    strong {
      display: block;
      margin-bottom: 2px;
      font-size: 17px;
      font-weight: 700;
    }
    .text {
      display: block;
      color: var(--app-muted);
      font-size: 15px;
      line-height: 1.4;
    }
  `,
})
export class HowItWorksComponent {
  readonly steps = [
    {
      title: 'Post one photo a day',
      text: 'Your photo unlocks your friends’ photos. Where you took it stays secret.',
    },
    {
      title: 'Guess where your friends were',
      text: 'Drop a pin on the map. Each photo is open for 24 hours.',
    },
    {
      title: 'Climb the ranking',
      text: 'The closer your pin, the more points. Every photo has its own ranking.',
    },
  ];
}
