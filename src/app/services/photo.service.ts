import { Injectable } from '@angular/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

import type { LatLng } from '../core/models';

export interface CapturedPhoto {
  blob: Blob;
  previewUrl: string;
}

@Injectable({ providedIn: 'root' })
export class PhotoService {
  /**
   * Gets a photo (camera or library on the phone, file picker in the browser) and re-encodes it as JPEG.
   * This strips the EXIF data – important, because it would contain the GPS position (= the answer!).
   */
  async capture(): Promise<CapturedPhoto | null> {
    let dataUrl: string | null;
    if (Capacitor.isNativePlatform()) {
      const photo = await Camera.getPhoto({
        // Camera or photo library – the location can be set by hand afterwards
        source: CameraSource.Prompt,
        promptLabelHeader: 'Add photo',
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

    const blob = await this.reencode(dataUrl, 1600);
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

  private reencode(dataUrl: string, maxSize: number): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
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
