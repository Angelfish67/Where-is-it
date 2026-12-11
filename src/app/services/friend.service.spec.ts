import { TestBed } from '@angular/core/testing';

import { supabase } from '../core/supabase';

import { AuthService } from './auth.service';
import { FriendService } from './friend.service';

const ME = 'me-id';

const rows = [
  {
    id: 1,
    status: 'accepted',
    requester_id: ME,
    requester: { username: 'samira', avatar_path: null },
    addressee: { username: 'ben', avatar_path: 'ben-id/a.jpg' },
  },
  {
    id: 2,
    status: 'pending',
    requester_id: 'lena-id',
    requester: { username: 'lena', avatar_path: null },
    addressee: { username: 'samira', avatar_path: null },
  },
  {
    id: 3,
    status: 'pending',
    requester_id: ME,
    requester: { username: 'samira', avatar_path: null },
    addressee: { username: 'max', avatar_path: null },
  },
  {
    id: 4,
    status: 'accepted',
    requester_id: 'chris-id',
    requester: { username: 'chris', avatar_path: null },
    addressee: { username: 'samira', avatar_path: null },
  },
];

describe('FriendService', () => {
  let service: FriendService;
  let from: ReturnType<typeof vi.spyOn>;
  let rpc: ReturnType<typeof vi.spyOn>;

  function table(result: { data?: unknown; error: unknown }) {
    const calls: Record<string, unknown[]> = {};
    const builder: Record<string, unknown> = {};
    for (const name of ['select', 'order', 'update', 'delete', 'eq']) {
      builder[name] = (...args: unknown[]) => {
        calls[name] = args;
        return name === 'order' || name === 'eq' ? Promise.resolve(result) : builder;
      };
    }
    from.mockReturnValue(builder as never);
    return calls;
  }

  beforeEach(() => {
    from = vi.spyOn(supabase, 'from');
    rpc = vi.spyOn(supabase, 'rpc');
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { userId: () => ME } }],
    });
    service = TestBed.inject(FriendService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the other person of each friendship and marks incoming requests', async () => {
    table({ data: rows, error: null });
    const list = await service.list();
    expect(from).toHaveBeenCalledWith('friendships');
    expect(list).toEqual([
      { id: 1, status: 'accepted', incoming: false, otherName: 'ben', otherAvatar: 'ben-id/a.jpg' },
      { id: 2, status: 'pending', incoming: true, otherName: 'lena', otherAvatar: null },
      { id: 3, status: 'pending', incoming: false, otherName: 'max', otherAvatar: null },
      { id: 4, status: 'accepted', incoming: true, otherName: 'chris', otherAvatar: null },
    ]);
  });

  it('counts only incoming open requests for the badge', async () => {
    table({ data: rows, error: null });
    await service.list();
    expect(service.pendingCount()).toBe(1);
  });

  it('turns a database error into a readable message', async () => {
    table({ data: null, error: { message: 'JWT expired' } });
    await expect(service.list()).rejects.toThrow('Your session has expired. Please log in again.');
  });

  it('keeps the badge when refreshing it fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    table({ data: rows, error: null });
    await service.list();
    table({ data: null, error: { message: 'boom' } });
    await expect(service.refreshPendingCount()).resolves.toBeUndefined();
    expect(service.pendingCount()).toBe(1);
  });

  it('explains each answer of a friend request', async () => {
    const answers: [string, string][] = [
      ['requested', 'Friend request sent. You’ll see their photos once they accept.'],
      ['accepted', 'You’re now friends! 🎉'],
      ['already_friends', 'You’re already friends.'],
      ['already_requested', 'You’ve already sent a request. Waiting for them to accept.'],
    ];
    for (const [data, text] of answers) {
      rpc.mockResolvedValueOnce({ data, error: null } as never);
      await expect(service.request('ben')).resolves.toBe(text);
    }
    expect(rpc).toHaveBeenCalledWith('send_friend_request', { p_query: 'ben' });
  });

  it('shows the server message when nobody is found', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: 'No one found with that username or code' } } as never);
    await expect(service.request('nobody')).rejects.toThrow('No one found with that username or code');
  });

  it('accepts a request by changing only its status', async () => {
    const calls = table({ error: null });
    await service.accept(7);
    expect(calls['update']).toEqual([{ status: 'accepted' }]);
    expect(calls['eq']).toEqual(['id', 7]);
  });

  it('removes a friendship by id', async () => {
    const calls = table({ error: null });
    await service.remove(9);
    expect(calls['delete']).toEqual([]);
    expect(calls['eq']).toEqual(['id', 9]);
  });
});
