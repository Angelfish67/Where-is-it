import { Component, computed, input, linkedSignal } from '@angular/core';

import { supabase } from '../../core/supabase';

@Component({
  selector: 'app-avatar',
  template: `
    <span
      class="avatar"
      [class.sm]="size() === 'sm'"
      [class.lg]="size() === 'lg'"
      [class.xl]="size() === 'xl'"
      aria-hidden="true"
    >
      @if (url() && !failed()) {
        <img [src]="url()" alt="" loading="lazy" (error)="failed.set(true)" />
      } @else {
        {{ initial() }}
      }
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    .avatar {
      overflow: hidden;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
  `,
})
export class AvatarComponent {
  readonly name = input<string>('');
  readonly path = input<string | null | undefined>(null);
  readonly size = input<'sm' | 'md' | 'lg' | 'xl'>('md');

  protected readonly failed = linkedSignal({ source: this.path, computation: () => false });
  protected readonly initial = computed(() => (this.name() || '?').charAt(0));
  protected readonly url = computed(() => {
    const path = this.path();
    return path ? supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl : null;
  });
}
