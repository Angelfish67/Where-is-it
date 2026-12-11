import { TestBed } from '@angular/core/testing';
import { ToastController } from '@ionic/angular';

import { AppErrorHandler, logAndIgnore, logError } from './errors';

describe('error helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('logs with a context label', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const err = new Error('nope');
    logError('Upload', err);
    logAndIgnore('Status bar')(err);
    expect(warn).toHaveBeenNthCalledWith(1, '[Upload]', err);
    expect(warn).toHaveBeenNthCalledWith(2, '[Status bar]', err);
  });

  describe('AppErrorHandler', () => {
    let present: ReturnType<typeof vi.fn>;
    let create: ReturnType<typeof vi.fn>;
    let handler: AppErrorHandler;

    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      present = vi.fn().mockResolvedValue(undefined);
      create = vi.fn().mockResolvedValue({ present });
      TestBed.configureTestingModule({
        providers: [AppErrorHandler, { provide: ToastController, useValue: { create } }],
      });
      handler = TestBed.inject(AppErrorHandler);
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-11T12:00:00Z'));
    });

    it('shows a friendly toast for an unexpected error', async () => {
      handler.handleError(new Error('x'));
      await vi.waitFor(() => expect(present).toHaveBeenCalled());
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Something went wrong. Please try again.', color: 'danger' }),
      );
    });

    it('shows at most one toast every 4 seconds', () => {
      handler.handleError(new Error('1'));
      handler.handleError(new Error('2'));
      vi.advanceTimersByTime(3999);
      handler.handleError(new Error('3'));
      expect(create).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(2);
      handler.handleError(new Error('4'));
      expect(create).toHaveBeenCalledTimes(2);
    });

    it('mentions the connection when offline', () => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      handler.handleError(new Error('x'));
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'No internet connection. Check your connection and try again.' }),
      );
    });
  });
});
