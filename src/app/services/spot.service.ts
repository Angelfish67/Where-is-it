import { Injectable, inject } from '@angular/core';

import { todayInSwitzerland } from '../core/format';
import type { FeedSpot, GuessResult, LatLng, LeaderboardEntry, MySpot, Spot } from '../core/models';
import { errorMessage, supabase } from '../core/supabase';

import { AuthService } from './auth.service';

const BUCKET = 'spot-photos';

@Injectable({ providedIn: 'root' })
export class SpotService {
  private readonly auth = inject(AuthService);
  private readonly urlCache = new Map<string, { url: string; until: number }>();

  async getFeed(): Promise<FeedSpot[]> {
    const { data, error } = await supabase.rpc('get_feed');
    if (error) throw new Error(errorMessage(error));
    return data as FeedSpot[];
  }

  async getMySpots(): Promise<MySpot[]> {
    const { data, error } = await supabase.rpc('get_my_spots');
    if (error) throw new Error(errorMessage(error));
    return data as MySpot[];
  }

  async getSpot(id: string): Promise<Spot> {
    const { data, error } = await supabase
      .from('spots')
      .select('id, creator_id, photo_path, hint, created_at, expires_at, profiles(username)')
      .eq('id', id)
      .single();
    if (error) throw new Error(errorMessage(error));
    return data as unknown as Spot;
  }

  async hasGuessed(spotId: string): Promise<boolean> {
    const { data } = await supabase
      .from('guesses')
      .select('id')
      .eq('spot_id', spotId)
      .eq('user_id', this.auth.userId()!)
      .maybeSingle();
    return !!data;
  }

  async postedToday(): Promise<boolean> {
    const { count } = await supabase
      .from('spots')
      .select('id', { count: 'exact', head: true })
      .eq('creator_id', this.auth.userId()!)
      .eq('post_date', todayInSwitzerland());
    return (count ?? 0) > 0;
  }

  /** Uploads the photo, then stores the spot and its secret solution */
  async createSpot(photo: Blob, position: LatLng, hint: string): Promise<string> {
    const path = `${this.auth.userId()}/${crypto.randomUUID()}.jpg`;
    const upload = await supabase.storage.from(BUCKET).upload(path, photo, { contentType: 'image/jpeg' });
    if (upload.error) throw new Error(errorMessage(upload.error));

    const { data, error } = await supabase.rpc('create_spot', {
      p_photo_path: path,
      p_hint: hint,
      p_lat: position.lat,
      p_lng: position.lng,
    });
    if (error) {
      await supabase.storage.from(BUCKET).remove([path]);
      throw new Error(errorMessage(error));
    }
    return data as string;
  }

  async deleteSpot(id: string, photoPath: string): Promise<void> {
    const { error } = await supabase.from('spots').delete().eq('id', id);
    if (error) throw new Error(errorMessage(error));
    await supabase.storage.from(BUCKET).remove([photoPath]);
  }

  async submitGuess(spotId: string, guess: LatLng): Promise<GuessResult> {
    const { data, error } = await supabase.rpc('submit_guess', {
      p_spot: spotId,
      p_lat: guess.lat,
      p_lng: guess.lng,
    });
    if (error) throw new Error(errorMessage(error));
    return (data as GuessResult[])[0];
  }

  async getSolution(spotId: string): Promise<LatLng | null> {
    const { data } = await supabase.from('spot_solutions').select('lat, lng').eq('spot_id', spotId).maybeSingle();
    return data;
  }

  async getLeaderboard(spotId: string): Promise<LeaderboardEntry[]> {
    const { data, error } = await supabase.rpc('get_leaderboard', { p_spot: spotId });
    if (error) throw new Error(errorMessage(error));
    return data as LeaderboardEntry[];
  }

  /** Calls onChange whenever someone submits a new guess. Returns an unsubscribe function. */
  watchGuesses(spotId: string, onChange: () => void): () => void {
    const channel = supabase
      .channel(`guesses-${spotId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'guesses', filter: `spot_id=eq.${spotId}` },
        () => onChange(),
      )
      .subscribe();
    return () => void supabase.removeChannel(channel);
  }

  /** Signed URLs for private photos (valid 1 h, cached) */
  async photoUrls(paths: string[]): Promise<Record<string, string>> {
    const now = Date.now();
    const result: Record<string, string> = {};
    const missing = paths.filter((p) => {
      const hit = this.urlCache.get(p);
      if (hit && hit.until > now) result[p] = hit.url;
      return !result[p];
    });
    if (missing.length) {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(missing, 3600);
      if (error) throw new Error(errorMessage(error));
      for (const item of data) {
        if (item.path && item.signedUrl) {
          result[item.path] = item.signedUrl;
          this.urlCache.set(item.path, { url: item.signedUrl, until: now + 50 * 60 * 1000 });
        }
      }
    }
    return result;
  }

  async photoUrl(path: string): Promise<string> {
    return (await this.photoUrls([path]))[path];
  }
}
