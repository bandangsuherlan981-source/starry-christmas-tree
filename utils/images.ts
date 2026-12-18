export const MAX_PHOTOS = 22;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片无法读取'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compress and normalise an uploaded photo so the 3D textures and share links stay light.
 */
export async function fileToPhotoDataUrl(file: File, maxDim = 1400, quality = 0.86): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  if (!longest) throw new Error('图片尺寸无效');

  const scale = Math.min(1, maxDim / longest);
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持图片处理');

  ctx.fillStyle = '#0b0b0b';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', quality);
}

export async function preparePhotos(files: File[]): Promise<string[]> {
  const imageFiles = files.filter((file) => file.type.startsWith('image/')).slice(0, MAX_PHOTOS);
  const results: string[] = [];
  for (const file of imageFiles) {
    try {
      results.push(await fileToPhotoDataUrl(file));
    } catch (error) {
      console.warn(`跳过无法处理的图片: ${file.name}`, error);
    }
  }
  return results;
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(',');
  const mime = /:(.*?);/.exec(meta)?.[1] || 'image/jpeg';
  const byteString = atob(base64 || '');
  const array = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i++) {
    array[i] = byteString.charCodeAt(i);
  }
  return new Blob([array], { type: mime });
}
