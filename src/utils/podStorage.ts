import { supabase } from '../lib/supabase';

export interface CompressedImageResult {
  blob: Blob;
  dataUrl: string;
  originalKb: number;
  compressedKb: number;
}

/**
 * Compresses camera/gallery photos on-device using an offscreen Canvas
 * so uploads stay tiny (~80-200 KB) on weak 2G/3G networks.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.72
): Promise<CompressedImageResult> {
  const originalKb = Math.max(1, Math.round(file.size / 1024));

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = bitmapUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas compression is unavailable on this browser.');
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Image compression failed.'))),
        'image/jpeg',
        quality
      );
    });

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        typeof reader.result === 'string'
          ? resolve(reader.result)
          : reject(new Error('Failed to encode compressed image.'));
      reader.onerror = () => reject(new Error('Failed to read compressed image.'));
      reader.readAsDataURL(blob);
    });

    return {
      blob,
      dataUrl,
      originalKb,
      compressedKb: Math.max(1, Math.round(blob.size / 1024)),
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export const POD_STORAGE_BUCKET = 'pod-photos';

/**
 * Uploads a compressed JPEG blob to Supabase Storage bucket `pod-photos`.
 * Returns the public URL on success, or throws if offline / bucket unavailable.
 */
export async function uploadPodPhotoToStorage(params: {
  blob: Blob;
  companyId: string;
  tripId: string;
  prefix?: 'pod' | 'fuel' | 'odo';
}): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase Storage is not configured.');
  }

  const prefix = params.prefix ?? 'pod';
  const safeCompany = params.companyId || 'default';
  const safeTrip = params.tripId || 'general';
  const path = `${safeCompany}/${safeTrip}/${prefix}-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from(POD_STORAGE_BUCKET)
    .upload(path, params.blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from(POD_STORAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
