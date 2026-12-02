export interface ProcessedMedia {
  dataUrl: string;
  mediaType: 'image' | 'video';
  sizeBytes: number;
}

/**
 * Optimizes user-uploaded images on the client (max 1440px, JPEG/WebP quality 0.82)
 * to keep uploads fast and storage minimal. Videos are validated against tier limits.
 */
export async function processUploadedFile(
  file: File,
  maxVideoMb = 30
): Promise<ProcessedMedia> {
  const isVideo = file.type.startsWith('video/');
  const isImage = file.type.startsWith('image/');

  if (!isVideo && !isImage) {
    throw new Error('UNSUPPORTED_FILE_TYPE');
  }

  if (isVideo) {
    const maxBytes = maxVideoMb * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new Error(`VIDEO_TOO_LARGE:${maxVideoMb}`);
    }
    const dataUrl = await readFileAsDataUrl(file);
    return { dataUrl, mediaType: 'video', sizeBytes: file.size };
  }

  // Compress images via Canvas when available in browser
  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const compressed = await compressImageDataUrl(rawDataUrl, 1440, 0.82);
    const approxBytes = Math.round((compressed.length * 3) / 4);
    return { dataUrl: compressed, mediaType: 'image', sizeBytes: approxBytes };
  } catch {
    const fallbackUrl = await readFileAsDataUrl(file);
    return { dataUrl: fallbackUrl, mediaType: 'image', sizeBytes: file.size };
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.readAsDataURL(file);
  });
}

function compressImageDataUrl(
  dataUrl: string,
  maxDim: number,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const output = canvas.toDataURL('image/webp', quality);
      resolve(output.startsWith('data:image/webp') ? output : canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
    img.src = dataUrl;
  });
}
