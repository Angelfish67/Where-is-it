import { Injectable, computed, signal } from '@angular/core';
import type { Session } from '@supabase/supabase-js';

import type { Profile, Stats } from '../core/models';
import { errorMessage, supabase } from '../core/supabase';

export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly session = signal<Session | null>(null);
  readonly profile = signal<Profile | null>(null);
  readonly userId = computed(() => this.session()?.user.id ?? null);

  private readonly ready: Promise<void>;

  constructor() {
    this.ready = supabase.auth.getSession().then(async ({ data }) => {
      this.session.set(data.session);
      if (data.session) await this.loadProfile();
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      this.session.set(session);
      // Supabase recommends not awaiting other Supabase calls inside this callback
      setTimeout(() => (session ? this.loadProfile() : this.profile.set(null)));
    });
  }

  /** Resolves once the stored session has been restored (used by the guards) */
  whenReady(): Promise<void> {
    return this.ready;
  }

  async loadProfile(): Promise<void> {
    const id = this.userId();
    if (!id) return;
    const { data } = await supabase.from('profiles').select('id, username, friend_code').eq('id', id).single();
    this.profile.set(data);
  }

  async signIn(email: string, password: string): Promise<void> {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(
        error.message === 'Invalid login credentials'
          ? 'Email or password is incorrect. Check both and try again.'
          : errorMessage(error),
      );
    }
  }

  async isUsernameAvailable(username: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('username_available', { p_username: username.trim().toLowerCase() });
    if (error) throw new Error(errorMessage(error));
    return !!data;
  }

  /** @returns true if logged in right away, false if the email has to be confirmed first */
  async signUp(email: string, password: string, username: string): Promise<boolean> {
    const name = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(name)) {
      throw new Error('Usernames have 3–20 characters: lowercase letters, numbers, “_” and “.”');
    }
    if (!(await this.isUsernameAvailable(name))) {
      throw new Error(`“${name}” is already taken. Please choose another username.`);
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username: name } },
    });
    if (error) throw new Error(errorMessage(error));
    return !!data.session;
  }

  async signOut(): Promise<void> {
    await supabase.auth.signOut();
  }

  async stats(): Promise<Stats | null> {
    const { data, error } = await supabase.rpc('get_my_stats');
    if (error) throw new Error(errorMessage(error));
    return (data as Stats[])[0] ?? null;
  }
}
