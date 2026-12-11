import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

import type { LatLng } from '../core/models';

export interface CapturedPhoto {
  blob: Blob;
  previewUrl: string;
}

export interface CaptureOptions {
  maxSize?: number;
  square?: boolean;
  header?: string;
}

@Injectable({ providedIn: 'root' })
export class PhotoService {
  async capture(options: CaptureOptions = {}): Promise<CapturedPhoto | null> {
    const { maxSize = 1600, square = false, header = 'Add photo' } = options;
    let dataUrl: string | null;
    if (Capacitor.isNativePlatform()) {
      const photo = await Camera.getPhoto({
        source: CameraSource.Prompt,
        promptLabelHeader: header,
        promptLabelPicture: 'Take photo',
        promptLabelPhoto: 'Choose from library',
        promptLabelCancel: 'Cancel',
        resultType: CameraResultType.DataUrl,
        quality: 85,
        correctOrientation: true,
        saveToGallery: false,
      });
      dataUrl = photo.dataUrl ?? null;
    } else {
      dataUrl = await this.pickFileInBrowser();
    }
    if (!dataUrl) return null;

    const blob = await this.reencode(dataUrl, maxSize, square);
    return { blob, previewUrl: URL.createObjectURL(blob) };
  }

  async currentPosition(): Promise<LatLng & { accuracy: number }> {
    const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000 });
    return { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
  }

  private pickFileInBrowser(): Promise<string | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('cancel', () => resolve(null));
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
      input.click();
    });
  }

  private reencode(dataUrl: string, maxSize: number, square: boolean): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sw = square ? side : img.width;
        const sh = square ? side : img.height;
        const sx = (img.width - sw) / 2;
        const sy = (img.height - sh) / 2;
        const scale = Math.min(1, maxSize / Math.max(sw, sh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(sw * scale);
        canvas.height = Math.round(sh * scale);
        canvas.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('The photo could not be processed. Please try another one.'))),
          'image/jpeg',
          0.85,
        );
      };
      img.onerror = () => reject(new Error('The photo could not be opened. Please try another one.'));
      img.src = dataUrl;
    });
  }
}
