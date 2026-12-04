import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

// Important: inject() must come BEFORE the first await,
// after that we are no longer in the injection context.

/** Only signed-in users may enter the app, otherwise → /login */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  return auth.session() ? true : router.parseUrl('/login');
};

/** Signed-in users skip the login page */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  return auth.session() ? router.parseUrl('/tabs/feed') : true;
};
