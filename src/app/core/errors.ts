import type { ErrorHandler } from '@angular/core';
import { Injectable, inject } from '@angular/core';
import { ToastController } from '@ionic/angular';

export function logError(context: string, err: unknown): void {
  console.warn(`[${context}]`, err);
}

export function logAndIgnore(context: string): (err: unknown) => void {
  return (err) => logError(context, err);
}

@Injectable()
export class AppErrorHandler implements ErrorHandler {
  private readonly toast = inject(ToastController);
  private lastShown = 0;

  handleError(error: unknown): void {
    console.error(error);
    const now = Date.now();
    if (now - this.lastShown < 4000) return;
    this.lastShown = now;
    const message = navigator.onLine
      ? 'Something went wrong. Please try again.'
      : 'No internet connection. Check your connection and try again.';
    this.toast
      .create({ message, color: 'danger', duration: 3500, position: 'top' })
      .then((t) => t.present())
      .catch((e: unknown) => console.error(e));
  }
}
