export interface Profile {
  id: string;
  username: string;
  friend_code: string;
  avatar_path: string | null;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface FeedSpot {
  id: string;
  creator_id: string;
  creator_name: string;
  creator_avatar: string | null;
  photo_path: string;
  hint: string | null;
  created_at: string;
  expires_at: string;
  guess_count: number;
  my_points: number | null;
  my_place: number | null;
}

export interface MySpot {
  id: string;
  photo_path: string;
  hint: string | null;
  created_at: string;
  expires_at: string;
  guess_count: number;
  leader_name: string | null;
  leader_distance: number | null;
}

export interface Spot {
  id: string;
  creator_id: string;
  photo_path: string;
  hint: string | null;
  created_at: string;
  expires_at: string;
  profiles: { username: string } | null;
}

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  avatar_path: string | null;
  lat: number;
  lng: number;
  distance_m: number;
  points: number;
  created_at: string;
  place: number;
}

export interface GuessResult {
  distance_m: number;
  points: number;
  place: number;
  total: number;
}

export interface Stats {
  guesses: number;
  wins: number;
  podiums: number;
  avg_distance: number | null;
  posts: number;
  streak: number;
}

export interface Friendship {
  id: number;
  status: 'pending' | 'accepted';
  otherName: string;
  otherAvatar: string | null;
  incoming: boolean;
}
