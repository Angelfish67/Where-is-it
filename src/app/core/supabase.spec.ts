import { errorMessage } from './supabase';

describe('errorMessage', () => {
  let online = true;

  beforeEach(() => {
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes a server message through', () => {
    expect(errorMessage({ message: 'Post today’s photo first to unlock guessing' })).toBe(
      'Post today’s photo first to unlock guessing',
    );
    expect(errorMessage(new Error('Only friends can guess this photo'))).toBe('Only friends can guess this photo');
  });

  it('falls back to a generic text when there is no message', () => {
    expect(errorMessage(null)).toBe('Something went wrong. Please try again.');
    expect(errorMessage('boom')).toBe('Something went wrong. Please try again.');
    expect(errorMessage({ message: '' })).toBe('Something went wrong. Please try again.');
  });

  it('explains network problems', () => {
    const text = 'No internet connection. Check your connection and try again.';
    expect(errorMessage(new TypeError('Failed to fetch'))).toBe(text);
    expect(errorMessage({ message: 'NetworkError when attempting to fetch resource.' })).toBe(text);
    online = false;
    expect(errorMessage({ message: 'anything' })).toBe(text);
  });

  it('translates auth errors into plain language', () => {
    expect(errorMessage({ message: 'JWT expired' })).toBe('Your session has expired. Please log in again.');
    expect(errorMessage({ message: 'Invalid Refresh Token: Refresh Token Not Found' })).toBe(
      'Your session has expired. Please log in again.',
    );
    expect(errorMessage({ message: 'email rate limit exceeded' })).toBe(
      'Too many attempts. Please wait a minute and try again.',
    );
    expect(errorMessage({ message: 'User already registered' })).toBe(
      'An account with this email already exists. Try logging in instead.',
    );
    expect(errorMessage({ message: 'Password should be at least 6 characters.' })).toBe(
      'Your password needs at least 6 characters.',
    );
    expect(errorMessage({ message: 'Unable to validate email address: invalid format' })).toBe(
      'Please enter a valid email address.',
    );
  });
});
