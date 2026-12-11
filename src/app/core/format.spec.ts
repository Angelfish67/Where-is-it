import {
  formatDistance,
  formatPoints,
  isOpen,
  medal,
  noun,
  ordinal,
  plural,
  timeAgo,
  timeLeft,
  todayInSwitzerland,
  verdict,
} from './format';

describe('format helpers', () => {
  const NOW = new Date('2026-12-11T12:00:00Z');

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const inMinutes = (min: number): string => new Date(NOW.getTime() + min * 60_000).toISOString();

  describe('formatDistance', () => {
    it('shows metres below 1 km', () => {
      expect(formatDistance(0)).toBe('0 m');
      expect(formatDistance(149.6)).toBe('150 m');
      expect(formatDistance(999)).toBe('999 m');
    });

    it('shows one decimal between 1 and 10 km', () => {
      expect(formatDistance(1000)).toBe('1.0 km');
      expect(formatDistance(2140)).toBe('2.1 km');
      expect(formatDistance(9949)).toBe('9.9 km');
    });

    it('shows whole kilometres with thousands separators from 10 km', () => {
      expect(formatDistance(12_400)).toBe('12 km');
      expect(formatDistance(1_234_567)).toBe('1,235 km');
    });
  });

  it('formats points with thousands separators', () => {
    expect(formatPoints(0)).toBe('0');
    expect(formatPoints(3900)).toBe('3,900');
    expect(formatPoints(5000)).toBe('5,000');
  });

  describe('isOpen and timeLeft', () => {
    it('treats a photo as open until it expires', () => {
      expect(isOpen(inMinutes(1))).toBe(true);
      expect(isOpen(inMinutes(-1))).toBe(false);
      expect(isOpen(NOW.toISOString())).toBe(false);
    });

    it('counts down in hours, then minutes, then closes', () => {
      expect(timeLeft(inMinutes(23 * 60 + 59))).toBe('23 h left');
      expect(timeLeft(inMinutes(60))).toBe('1 h left');
      expect(timeLeft(inMinutes(59))).toBe('59 min left');
      expect(timeLeft(inMinutes(0.5))).toBe('1 min left');
      expect(timeLeft(inMinutes(0))).toBe('Closed');
      expect(timeLeft(inMinutes(-5))).toBe('Closed');
    });
  });

  it('describes how long ago something happened', () => {
    expect(timeAgo(inMinutes(-0.5))).toBe('Just now');
    expect(timeAgo(inMinutes(-5))).toBe('5 min ago');
    expect(timeAgo(inMinutes(-60))).toBe('1 h ago');
    expect(timeAgo(inMinutes(-23 * 60))).toBe('23 h ago');
    expect(timeAgo(inMinutes(-24 * 60))).toBe('Yesterday');
    expect(timeAgo(inMinutes(-3 * 24 * 60))).toBe('3 days ago');
  });

  it('gives medals only to the top three', () => {
    expect(medal(1)).toBe('🥇');
    expect(medal(2)).toBe('🥈');
    expect(medal(3)).toBe('🥉');
    expect(medal(4)).toBe('');
    expect(medal(0)).toBe('');
  });

  it('builds English ordinals', () => {
    const cases: [number, string][] = [
      [1, '1st'],
      [2, '2nd'],
      [3, '3rd'],
      [4, '4th'],
      [11, '11th'],
      [12, '12th'],
      [13, '13th'],
      [21, '21st'],
      [22, '22nd'],
      [101, '101st'],
      [111, '111th'],
    ];
    for (const [n, text] of cases) expect(ordinal(n)).toBe(text);
  });

  it('picks singular or plural', () => {
    expect(noun(1, 'friend', 'friends')).toBe('friend');
    expect(noun(0, 'friend', 'friends')).toBe('friends');
    expect(plural(1, 'guess', 'guesses')).toBe('1 guess');
    expect(plural(3, 'guess', 'guesses')).toBe('3 guesses');
  });

  it('rates a guess by distance', () => {
    expect(verdict(10)).toBe('Spot on!');
    expect(verdict(50)).toBe('Very close');
    expect(verdict(299)).toBe('Very close');
    expect(verdict(300)).toBe('Not bad');
    expect(verdict(1500)).toBe('Getting there');
    expect(verdict(5000)).toBe('Way off');
  });

  describe('todayInSwitzerland', () => {
    it('returns the date in Zurich as YYYY-MM-DD', () => {
      expect(todayInSwitzerland()).toBe('2026-12-11');
    });

    it('already switches to the next day after midnight in Zurich', () => {
      vi.setSystemTime(new Date('2026-12-11T23:30:00Z'));
      expect(todayInSwitzerland()).toBe('2026-12-12');
    });

    it('uses summer time in summer', () => {
      vi.setSystemTime(new Date('2026-07-01T21:59:00Z'));
      expect(todayInSwitzerland()).toBe('2026-07-01');
      vi.setSystemTime(new Date('2026-07-01T22:00:00Z'));
      expect(todayInSwitzerland()).toBe('2026-07-02');
    });
  });
});
