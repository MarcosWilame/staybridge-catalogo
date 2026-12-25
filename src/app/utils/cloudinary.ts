// Public upload settings: safe to ship in the browser. The API secret remains server-side only.
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'duvfkdfmx';
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'staybridge_unsigned';
const CLOUDINARY_FOLDER = import.meta.env.VITE_CLOUDINARY_FOLDER || 'staybridge/properties';

export type ImageVariant = 'card' | 'detail' | 'thumb' | 'admin';

const IMAGE_TRANSFORMS: Record<ImageVariant, string> = {
  card: 'f_auto,q_auto,c_fill,w_720,h_520',
  detail: 'f_auto,q_auto,c_fill,w_1200,h_760',
  thumb: 'f_auto,q_auto,c_fill,w_240,h_180',
  admin: 'f_auto,q_auto,c_fill,w_360,h_240',
};

const preloadedImages = new Map<string, Promise<void>>();

type CloudinaryUploadResponse = {
  secure_url?: string;
  public_id?: string;
  error?: {
    message?: string;
  };
};

export function isCloudinaryConfigured() {
  return Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET);
}

export function getOptimizedImageUrl(
  src: string | undefined,
  variant: ImageVariant
) {
  if (!src) return '';

  if (!src.includes('/res.cloudinary.com/') || !src.includes('/upload/')) {
    return src;
  }

  return src.replace('/upload/', `/upload/${IMAGE_TRANSFORMS[variant]}/`);
}

export function preloadImage(src: string | undefined) {
  if (!src || typeof window === 'undefined') return Promise.resolve();

  const existing = preloadedImages.get(src);
  if (existing) return existing;

  const request = new Promise<void>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve();
    image.onerror = () => resolve();
    image.src = src;
  });
  preloadedImages.set(src, request);
  return request;
}

export async function uploadImageToCloudinary(file: File) {
  return uploadMediaToCloudinary(file);
}

export async function uploadMediaToCloudinary(file: File, relativePath?: string) {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary nao configurado');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  const cleanPath = (relativePath || file.name).replaceAll('\\', '/').replace(/^\/+/, '');
  const parts = cleanPath.split('/').filter(Boolean);
  const fileName = parts.pop() || file.name;
  const folderPath = [CLOUDINARY_FOLDER, parts.join('/')].filter(Boolean).join('/');
  formData.append('folder', CLOUDINARY_FOLDER);
  // Keep the selected folder hierarchy visible in Cloudinary's folder browser.
  formData.append('asset_folder', folderPath);
  formData.append('public_id', [...parts, fileName.replace(/\.[^.]+$/, '')].filter(Boolean).join('/'));

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${file.type.startsWith('video/') ? 'video' : 'image'}/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = (await response.json()) as CloudinaryUploadResponse;

  if (!response.ok || !data.secure_url) {
    throw new Error(data.error?.message || 'Falha ao enviar imagem ao Cloudinary');
  }

  return data.secure_url;
}
