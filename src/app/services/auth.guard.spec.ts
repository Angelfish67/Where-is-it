import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type ActivatedRouteSnapshot, Router, type RouterStateSnapshot, type UrlTree } from '@angular/router';

import { authGuard, guestGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('route guards', () => {
  const session = signal<unknown>(null);

  beforeEach(() => {
    session.set(null);
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { session, whenReady: () => Promise.resolve() } }],
    });
  });

  const run = (guard: typeof authGuard) =>
    TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)) as Promise<
      boolean | UrlTree
    >;
  const url = (tree: boolean | UrlTree) => TestBed.inject(Router).serializeUrl(tree as UrlTree);

  it('sends signed-out users to the login page', async () => {
    expect(url(await run(authGuard))).toBe('/login');
  });

  it('lets signed-in users into the app', async () => {
    session.set({ user: { id: 'x' } });
    expect(await run(authGuard)).toBe(true);
  });

  it('keeps signed-in users away from the login page', async () => {
    session.set({ user: { id: 'x' } });
    expect(url(await run(guestGuard))).toBe('/tabs/feed');
  });

  it('shows the login page to signed-out users', async () => {
    expect(await run(guestGuard)).toBe(true);
  });

  it('waits until the session is known', async () => {
    let ready!: () => void;
    TestBed.overrideProvider(AuthService, {
      useValue: { session, whenReady: () => new Promise<void>((r) => (ready = r)) },
    });
    let done = false;
    const result = run(authGuard).then((r) => ((done = true), r));
    await Promise.resolve();
    expect(done).toBe(false);
    session.set({ user: { id: 'x' } });
    ready();
    expect(await result).toBe(true);
  });
});
