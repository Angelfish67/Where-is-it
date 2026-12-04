import { Injectable, inject, signal } from '@angular/core';

import type { Friendship } from '../core/models';
import { errorMessage, supabase } from '../core/supabase';

import { AuthService } from './auth.service';

interface FriendshipRow {
  id: number;
  status: 'pending' | 'accepted';
  requester_id: string;
  requester: { username: string } | null;
  addressee: { username: string } | null;
}

@Injectable({ providedIn: 'root' })
export class FriendService {
  private readonly auth = inject(AuthService);

  /** Number of incoming requests – shown as a badge on the Profile tab */
  readonly pendingCount = signal(0);

  async list(): Promise<Friendship[]> {
    const { data, error } = await supabase
      .from('friendships')
      .select(
        'id, status, requester_id, requester:profiles!friendships_requester_id_fkey(username), addressee:profiles!friendships_addressee_id_fkey(username)',
      )
      .order('created_at', { ascending: false });
    if (error) throw new Error(errorMessage(error));

    const me = this.auth.userId();
    const list = (data as unknown as FriendshipRow[]).map((row) => {
      const incoming = row.requester_id !== me;
      return {
        id: row.id,
        status: row.status,
        incoming,
        otherName: (incoming ? row.requester?.username : row.addressee?.username) ?? '?',
      };
    });
    this.pendingCount.set(list.filter((f) => f.status === 'pending' && f.incoming).length);
    return list;
  }

  async refreshPendingCount(): Promise<void> {
    try {
      await this.list();
    } catch {
      // Badge is a nice-to-have; ignore network errors here
    }
  }

  /** @returns message for the user */
  async request(query: string): Promise<string> {
    const { data, error } = await supabase.rpc('send_friend_request', { p_query: query });
    if (error) throw new Error(errorMessage(error));
    const messages: Record<string, string> = {
      requested: 'Friend request sent. You’ll see their photos once they accept.',
      accepted: 'You’re now friends! 🎉',
      already_friends: 'You’re already friends.',
      already_requested: 'You’ve already sent a request. Waiting for them to accept.',
    };
    return messages[data as string] ?? 'Done';
  }

  async accept(id: number): Promise<void> {
    const { error } = await supabase.from('friendships').update({ status: 'accepted' }).eq('id', id);
    if (error) throw new Error(errorMessage(error));
  }

  async remove(id: number): Promise<void> {
    const { error } = await supabase.from('friendships').delete().eq('id', id);
    if (error) throw new Error(errorMessage(error));
  }
}
