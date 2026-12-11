import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonInput, IonInputPasswordToggle, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { alertCircleOutline, checkmarkCircleOutline } from 'ionicons/icons';

import { logError } from '../../core/errors';
import { APP_NAME } from '../../core/format';
import { errorMessage, isSupabaseConfigured } from '../../core/supabase';
import { AuthService, USERNAME_PATTERN } from '../../services/auth.service';

type Mode = 'login' | 'register';
type FieldErrors = Partial<Record<'email' | 'password' | 'username', string>>;

@Component({
  selector: 'app-login',
  templateUrl: 'login.page.html',
  styleUrls: ['login.page.scss'],
  imports: [FormsModule, IonContent, IonInput, IonInputPasswordToggle, IonButton, IonSpinner, IonIcon],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly appName = APP_NAME;
  readonly configured = isSupabaseConfigured;
  readonly mode = signal<Mode>('login');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly info = signal('');
  readonly fieldErrors = signal<FieldErrors>({});
  readonly usernameFree = signal<boolean | null>(null);

  email = '';
  password = '';
  username = '';

  constructor() {
    addIcons({ alertCircleOutline, checkmarkCircleOutline });
  }

  setMode(value: Mode): void {
    this.mode.set(value);
    this.error.set('');
    this.info.set('');
    this.fieldErrors.set({});
  }

  clearError(field: keyof FieldErrors): void {
    if (this.fieldErrors()[field]) this.fieldErrors.update((e) => ({ ...e, [field]: undefined }));
  }

  async checkUsername(): Promise<void> {
    this.usernameFree.set(null);
    const name = this.username.trim().toLowerCase();
    if (!name) return;
    if (!USERNAME_PATTERN.test(name)) {
      this.fieldErrors.update((e) => ({ ...e, username: 'Use 3–20 characters: a–z, 0–9, “_” or “.”' }));
      return;
    }
    this.fieldErrors.update((e) => ({ ...e, username: undefined }));
    try {
      const free = await this.auth.isUsernameAvailable(name);
      this.usernameFree.set(free);
      if (!free) this.fieldErrors.update((e) => ({ ...e, username: `“${name}” is already taken` }));
    } catch (e) {
      logError('Username check', e);
      this.fieldErrors.update((errors) => ({
        ...errors,
        username: 'Couldn’t check the username right now. It will be checked again when you sign up.',
      }));
    }
  }

  private validate(): boolean {
    const errors: FieldErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(this.email.trim())) errors.email = 'Enter a valid email address, e.g. name@example.com';
    if (this.password.length < 6) errors.password = 'Your password needs at least 6 characters';
    if (this.mode() === 'register' && !USERNAME_PATTERN.test(this.username.trim().toLowerCase())) {
      errors.username = 'Use 3–20 characters: a–z, 0–9, “_” or “.”';
    }
    this.fieldErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  async submit(): Promise<void> {
    this.error.set('');
    this.info.set('');
    if (!this.validate()) return;

    this.busy.set(true);
    try {
      if (this.mode() === 'login') {
        await this.auth.signIn(this.email.trim(), this.password);
        await this.router.navigateByUrl('/tabs/feed', { replaceUrl: true });
      } else {
        const loggedIn = await this.auth.signUp(this.email.trim(), this.password, this.username);
        if (loggedIn) {
          await this.router.navigateByUrl('/tabs/profile', { replaceUrl: true });
        } else {
          this.mode.set('login');
          this.info.set('Almost done! Confirm your email address, then log in.');
        }
      }
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
