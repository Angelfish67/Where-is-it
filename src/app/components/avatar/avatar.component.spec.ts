import { TestBed } from '@angular/core/testing';

import { AvatarComponent } from './avatar.component';

describe('AvatarComponent', () => {
  function render(inputs: { name?: string; path?: string | null; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
    const fixture = TestBed.createComponent(AvatarComponent);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, box: el.querySelector('.avatar') as HTMLElement };
  }

  it('shows the first letter when there is no picture', () => {
    const { box } = render({ name: 'lina.travels' });
    expect(box.textContent?.trim()).toBe('l');
    expect(box.querySelector('img')).toBeNull();
  });

  it('shows a question mark without a name', () => {
    expect(render({}).box.textContent?.trim()).toBe('?');
  });

  it('loads the picture from the public avatars bucket', () => {
    const { box } = render({ name: 'ben', path: 'user-1/avatar.jpg' });
    const img = box.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toContain('/storage/v1/object/public/avatars/user-1/avatar.jpg');
    expect(img.getAttribute('alt')).toBe('');
  });

  it('falls back to the letter when the picture cannot load, and tries again for a new picture', () => {
    const { fixture, box } = render({ name: 'ben', path: 'user-1/broken.jpg' });
    box.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(box.querySelector('img')).toBeNull();
    expect(box.textContent?.trim()).toBe('b');

    fixture.componentRef.setInput('path', 'user-1/new.jpg');
    fixture.detectChanges();
    expect(box.querySelector('img')).not.toBeNull();
  });

  it('applies the size class', () => {
    expect(render({ size: 'lg' }).box.classList).toContain('lg');
    expect(render({ size: 'xl' }).box.classList).toContain('xl');
    const md = render({}).box.classList;
    expect([...md]).toEqual(['avatar']);
  });

  it('is hidden from screen readers', () => {
    expect(render({ name: 'ben' }).box.getAttribute('aria-hidden')).toBe('true');
  });
});
