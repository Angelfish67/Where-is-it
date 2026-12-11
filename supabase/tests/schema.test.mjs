// Tests supabase/schema.sql in PGlite (Postgres in Node), with the Supabase parts it needs
// (roles, auth.uid(), storage) recreated. Run: npm run test:db
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, describe, it } from 'node:test';

import { PGlite } from '@electric-sql/pglite';

const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

const ANNA = '00000000-0000-0000-0000-00000000000a';
const BEN = '00000000-0000-0000-0000-00000000000b';
const CHRIS = '00000000-0000-0000-0000-00000000000c';
const DORA = '00000000-0000-0000-0000-00000000000d';

const SUPABASE_STUBS = `
  create role anon nologin; create role authenticated nologin;
  grant usage on schema public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on sequences to anon, authenticated;
  create schema auth;
  create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('test.uid', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id serial primary key, bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema storage to authenticated;
  grant all on storage.objects to authenticated;
  grant usage on sequence storage.objects_id_seq to authenticated;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant execute on function storage.foldername(text) to authenticated;
  create publication supabase_realtime;
`;

const db = new PGlite();

/** Runs a query as a signed-in user, with row level security. */
async function as(uid, sql, params = []) {
  await db.exec(`reset role; select set_config('test.uid', '${uid}', false); set role authenticated;`);
  try {
    return (await db.query(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

/** Returns the error message, or null when the query worked. */
async function fails(uid, sql, params = []) {
  try {
    await as(uid, sql, params);
    return null;
  } catch (e) {
    return e.message;
  }
}

async function rejected(uid, sql, params = [], pattern) {
  const msg = await fails(uid, sql, params);
  assert.ok(msg, `expected an error for: ${sql}`);
  if (pattern) assert.match(msg, pattern);
}

const count = async (uid, sql, params = []) => (await as(uid, sql, params))[0].n;
const friendCode = async (uid) =>
  (await db.query(`select friend_code from profiles where id = $1`, [uid])).rows[0].friend_code;

// The tests build on each other, like a real day in the app: they run in order.
describe('supabase/schema.sql', () => {
  let spot;
  let benSpot;

  before(async () => {
    await db.exec(SUPABASE_STUBS);
  });

  it('can be run twice without errors', async () => {
    await db.exec(SCHEMA);
    await db.exec(SCHEMA);
  });

  it('creates a profile with a 6-character friend code for every new user', async () => {
    for (const [id, name] of [
      [ANNA, 'anna'],
      [BEN, 'ben'],
      [CHRIS, 'chris'],
      [DORA, 'dora'],
    ]) {
      await db.query(`insert into auth.users values ($1, $2)`, [id, JSON.stringify({ username: name })]);
    }
    assert.equal((await db.query('select count(*)::int n from profiles')).rows[0].n, 4);
    assert.match(await friendCode(ANNA), /^[A-Z0-9]{6}$/);
    assert.equal((await as('', `select username_available('anna') a`))[0].a, false);
    assert.equal((await as('', `select username_available('zoe') a`))[0].a, true);
  });

  describe('friends', () => {
    it('accepts automatically when both ask each other', async () => {
      assert.equal((await as(ANNA, `select send_friend_request('ben') r`))[0].r, 'requested');
      assert.equal((await as(BEN, `select send_friend_request('anna') r`))[0].r, 'accepted');
    });

    it('finds people by friend code and lets the addressee accept', async () => {
      await as(CHRIS, `select send_friend_request($1)`, [(await friendCode(ANNA)).toLowerCase()]);
      const [req] = await as(ANNA, `select id from friendships where requester_id = $1`, [CHRIS]);
      await as(ANNA, `update friendships set status = 'accepted' where id = $1`, [req.id]);
      assert.equal((await as(ANNA, `select are_friends($1, $2) f`, [ANNA, CHRIS]))[0].f, true);
    });

    it('answers a second request with already_friends', async () => {
      assert.equal((await as(ANNA, `select send_friend_request('ben') r`))[0].r, 'already_friends');
    });

    it('rejects unknown names and requests to yourself', async () => {
      await rejected(DORA, `select send_friend_request('nobody')`);
      await rejected(DORA, `select send_friend_request('dora')`);
    });

    it('hides other people’s friendships', async () => {
      assert.equal(await count(DORA, `select count(*)::int n from friendships`), 0);
    });

    it('does not let the requester accept their own request', async () => {
      await as(DORA, `select send_friend_request('chris')`);
      const rows = await as(DORA, `update friendships set status = 'accepted' where requester_id = $1 returning id`, [
        DORA,
      ]);
      assert.equal(rows.length, 0);
    });

    it('lets the addressee change only the status, not who the request is from', async () => {
      const [{ id }] = await as(CHRIS, `select id from friendships where requester_id = $1`, [DORA]);
      await rejected(CHRIS, `update friendships set requester_id = $1, status = 'accepted' where id = $2`, [BEN, id]);
      assert.equal(await fails(CHRIS, `update friendships set status = 'accepted' where id = $1`, [id]), null);
      await as(DORA, `delete from friendships where id = $1`, [id]);
      assert.equal((await as(DORA, `select are_friends($1, $2) f`, [DORA, CHRIS]))[0].f, false);
    });
  });

  describe('posting a photo', () => {
    it('only accepts photos from your own folder', async () => {
      await rejected(ANNA, `select create_spot($1, null, 47.378, 8.540)`, [`${BEN}/x.jpg`]);
    });

    it('creates the spot of the day', async () => {
      [{ id: spot }] = await as(ANNA, `select create_spot($1, 'Lots of trains', 47.378177, 8.540192) id`, [
        `${ANNA}/1.jpg`,
      ]);
      assert.ok(spot);
    });

    it('allows only one photo per day', async () => {
      await rejected(ANNA, `select create_spot($1, null, 1, 1)`, [`${ANNA}/2.jpg`]);
    });

    it('does not allow inserting spots directly', async () => {
      await rejected(ANNA, `insert into spots (creator_id, photo_path) values ($1, 'x')`, [ANNA]);
    });
  });

  describe('before guessing', () => {
    it('shows the photo to friends only', async () => {
      assert.equal(await count(BEN, `select count(*)::int n from spots`), 1);
      assert.equal(await count(BEN, `select count(*)::int n from get_feed()`), 1);
      assert.equal(await count(DORA, `select count(*)::int n from spots`), 0);
    });

    it('keeps the solution secret from friends but not from the creator', async () => {
      assert.equal(await count(BEN, `select count(*)::int n from spot_solutions`), 0);
      assert.equal(await count(ANNA, `select count(*)::int n from spot_solutions`), 1);
    });

    it('hides the ranking until you have guessed', async () => {
      await rejected(BEN, `select * from get_leaderboard($1)`, [spot]);
    });

    it('does not let you guess your own photo or a stranger’s photo', async () => {
      await rejected(ANNA, `select * from submit_guess($1, 47, 8)`, [spot]);
      await rejected(DORA, `select * from submit_guess($1, 47, 8)`, [spot]);
    });

    it('does not allow writing points directly', async () => {
      await rejected(
        BEN,
        `insert into guesses (spot_id, user_id, lat, lng, distance_m, points) values ($1, $2, 0, 0, 0, 5000)`,
        [spot, BEN],
      );
    });

    it('locks guessing until you posted your own photo today', async () => {
      await rejected(BEN, `select * from submit_guess($1, 47.3769, 8.5417)`, [spot], /Post today/);
      assert.equal(await count(BEN, `select count(*)::int n from guesses`), 0);
    });
  });

  describe('guessing', () => {
    let ben;

    before(async () => {
      [{ id: benSpot }] = await as(BEN, `select create_spot($1, null, 46.948, 7.447) id`, [`${BEN}/1.jpg`]);
      await as(CHRIS, `select create_spot($1, null, 47.05, 8.31)`, [`${CHRIS}/1.jpg`]);
    });

    it('measures the distance and gives a place', async () => {
      [ben] = await as(BEN, `select * from submit_guess($1, 47.3769, 8.5417)`, [spot]);
      assert.ok(ben.distance_m > 100 && ben.distance_m < 250, `distance ${ben.distance_m}`);
      assert.equal(Number(ben.place), 1);
      assert.equal(Number(ben.total), 1);
    });

    it('allows only one guess per photo', async () => {
      await rejected(BEN, `select * from submit_guess($1, 47, 8)`, [spot]);
    });

    it('gives fewer points and a lower place to a worse guess', async () => {
      const [chris] = await as(CHRIS, `select * from submit_guess($1, 47.3604, 8.53)`, [spot]);
      assert.equal(Number(chris.place), 2);
      assert.equal(Number(chris.total), 2);
      assert.ok(chris.points < ben.points);
    });

    it('shows the ranking and the solution after guessing', async () => {
      const board = await as(BEN, `select username, place from get_leaderboard($1)`, [spot]);
      assert.deepEqual(
        board.map((r) => r.username),
        ['ben', 'chris'],
      );
      assert.equal(await count(BEN, `select count(*)::int n from spot_solutions where spot_id = $1`, [spot]), 1);
      assert.equal(await count(BEN, `select count(*)::int n from guesses`), 2);
    });

    it('shows your place in the feed and the leader on your own photos', async () => {
      const [feed] = await as(CHRIS, `select my_place, guess_count from get_feed() where id = $1`, [spot]);
      assert.equal(Number(feed.my_place), 2);
      assert.equal(Number(feed.guess_count), 2);
      const [mine] = await as(ANNA, `select guess_count, leader_name from get_my_spots()`);
      assert.equal(Number(mine.guess_count), 2);
      assert.equal(mine.leader_name, 'ben');
    });

    it('keeps the internal ranking function private', async () => {
      await rejected(BEN, `select * from spot_leaderboard_all($1)`, [spot]);
    });

    it('gives 0 points for a guess 9000 km away instead of failing', async () => {
      assert.equal(await fails(ANNA, `select * from submit_guess($1, 37.422, -122.0841)`, [benSpot]), null);
      const [g] = await as(ANNA, `select distance_m, points from guesses where spot_id = $1 and user_id = $2`, [
        benSpot,
        ANNA,
      ]);
      assert.equal(g.points, 0);
      assert.ok(g.distance_m > 9_000_000);
    });
  });

  describe('after 24 hours', () => {
    before(async () => {
      await db.query(`update spots set expires_at = now() - interval '1 minute' where id = $1`, [spot]);
    });

    it('closes the photo for guessing', async () => {
      await rejected(DORA, `select * from submit_guess($1, 47, 8)`, [spot]);
    });

    it('counts wins, podiums and the streak', async () => {
      const [stats] = await as(BEN, `select * from get_my_stats()`);
      assert.equal(Number(stats.wins), 1);
      assert.equal(Number(stats.podiums), 1);
      assert.equal(Number(stats.guesses), 1);
      assert.equal(Number(stats.streak), 1);
    });
  });

  describe('storage', () => {
    it('lets friends load a photo but not strangers', async () => {
      await db.query(`insert into storage.objects (bucket_id, name) values ('spot-photos', $1)`, [`${ANNA}/1.jpg`]);
      assert.equal(await count(BEN, `select count(*)::int n from storage.objects`), 1);
      assert.equal(await count(DORA, `select count(*)::int n from storage.objects`), 0);
    });

    it('only allows uploads into your own folder', async () => {
      await rejected(BEN, `insert into storage.objects (bucket_id, name) values ('spot-photos', $1)`, [
        `${ANNA}/hack.jpg`,
      ]);
      assert.equal(
        await fails(ANNA, `insert into storage.objects (bucket_id, name) values ('avatars', $1)`, [`${ANNA}/1.jpg`]),
        null,
      );
      await rejected(BEN, `insert into storage.objects (bucket_id, name) values ('avatars', $1)`, [`${ANNA}/2.jpg`]);
    });
  });

  describe('profile pictures', () => {
    it('can only be set to a picture in your own folder', async () => {
      assert.equal(
        await fails(ANNA, `update profiles set avatar_path = $1 where id = $2`, [`${ANNA}/1.jpg`, ANNA]),
        null,
      );
      await rejected(ANNA, `update profiles set avatar_path = $1 where id = $2`, [`${BEN}/1.jpg`, ANNA]);
    });

    it('cannot be changed by someone else', async () => {
      const rows = await as(BEN, `update profiles set avatar_path = 'x' where id = $1 returning id`, [ANNA]);
      assert.equal(rows.length, 0);
    });

    it('appear in the feed and the ranking', async () => {
      await db.query(`update spots set expires_at = now() + interval '1 hour' where id = $1`, [spot]);
      const [feed] = await as(BEN, `select creator_avatar from get_feed() where creator_id = $1`, [ANNA]);
      assert.equal(feed.creator_avatar, `${ANNA}/1.jpg`);
      const board = await as(BEN, `select username, avatar_path from get_leaderboard($1)`, [benSpot]);
      assert.ok(board.some((r) => r.username === 'anna' && r.avatar_path === `${ANNA}/1.jpg`));
    });
  });

  it('prefers a username over an equal friend code', async () => {
    const code = await friendCode(ANNA);
    await db.query(`update profiles set username = $1 where id = $2`, [code.toLowerCase(), BEN]);
    await as(DORA, `select send_friend_request($1)`, [code]);
    const [req] = await as(
      DORA,
      `select addressee_id from friendships where requester_id = $1 and status = 'pending'`,
      [DORA],
    );
    assert.equal(req.addressee_id, BEN);
  });
});
