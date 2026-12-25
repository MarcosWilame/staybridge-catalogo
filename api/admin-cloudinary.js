import { assertSameOrigin, requireAdmin } from './_admin.js';
import { applyApiSecurityHeaders, enforceRateLimit } from './_security.js';

const CLOUD = process.env.CLOUDINARY_CLOUD_NAME || process.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const API_KEY = process.env.CLOUDINARY_API_KEY || '';
const API_SECRET = process.env.CLOUDINARY_API_SECRET || '';
const ROOT = process.env.CLOUDINARY_FOLDER || process.env.VITE_CLOUDINARY_FOLDER || 'staybridge/properties';
const IMAGE_EXT = /\.(avif|gif|heic|jpe?g|png|webp)$/i;
const VIDEO_EXT = /\.(avi|m4v|mov|mp4|mpeg|mpg|webm)$/i;

async function resources(resourceType, prefix) {
  const output = [];
  let nextCursor = '';
  do {
    const url = new URL(`https://api.cloudinary.com/v1_1/${CLOUD}/resources/${resourceType}/upload`);
    url.searchParams.set('prefix', prefix);
    url.searchParams.set('max_results', '500');
    if (nextCursor) url.searchParams.set('next_cursor', nextCursor);
    const response = await fetch(url, {
      headers: { Authorization: `Basic ${Buffer.from(`${API_KEY}:${API_SECRET}`).toString('base64')}` },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || `Cloudinary ${response.status}`);
    output.push(...(data.resources || []));
    nextCursor = data.next_cursor || '';
  } while (nextCursor);
  return output;
}

async function listCloudinaryFolders(prefix) {
  const path = [ROOT.replace(/\/+$/g, ''), prefix].filter(Boolean).join('/');
  const url = new URL(`https://api.cloudinary.com/v1_1/${CLOUD}/folders/${path}`);
  const response = await fetch(url, {
    headers: { Authorization: `Basic ${Buffer.from(`${API_KEY}:${API_SECRET}`).toString('base64')}` },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || `Cloudinary folders ${response.status}`);
  return data.folders || [];
}

export default async function handler(req, res) {
  applyApiSecurityHeaders(res);
  res.setHeader('Cache-Control', 'no-store');
  if (!enforceRateLimit(req, res, { limit: 120, namespace: 'admin-cloudinary' })) return;
  if (req.method !== 'GET' || !assertSameOrigin(req)) return res.status(403).json({ error: 'Invalid request' });
  if (!(await requireAdmin(req, res))) return;
  if (!CLOUD || !API_KEY || !API_SECRET) return res.status(503).json({ error: 'Cloudinary Admin API nao configurada' });

  try {
    const requestedPrefix = String(req.query?.prefix || '').replace(/^\/+|\/+$/g, '');
    const query = String(req.query?.query || '').trim().toLowerCase();
    const prefix = [ROOT.replace(/\/+$/g, ''), requestedPrefix].filter(Boolean).join('/');
    const [images, videos, cloudinaryFolders] = await Promise.all([
      resources('image', prefix),
      resources('video', prefix),
      listCloudinaryFolders(requestedPrefix),
    ]);
    const all = [
      ...images.map((item) => ({ ...item, kind: 'image' })),
      ...videos.map((item) => ({ ...item, kind: 'video' })),
    ].filter((item) => {
      const assetPath = item.asset_folder
        ? `${item.asset_folder}/${item.display_name || item.public_id.split('/').pop()}`
        : item.public_id;
      const path = `${assetPath}${item.format ? `.${item.format}` : ''}`;
      return !query || path.toLowerCase().includes(query);
    });
    const folders = new Map();
    for (const folder of cloudinaryFolders) {
      const fullFolder = String(folder.path || '').replace(/^\/+|\/+$/g, '');
      const relativeFolder = fullFolder.startsWith(`${ROOT}/`) ? fullFolder.slice(ROOT.length + 1) : fullFolder;
      const child = requestedPrefix && relativeFolder.startsWith(`${requestedPrefix}/`)
        ? relativeFolder.slice(requestedPrefix.length + 1).split('/')[0]
        : relativeFolder.split('/')[0];
      if (child) folders.set(child, { name: child, path: [requestedPrefix, child].filter(Boolean).join('/') });
    }
    const imageItems = [];
    const videoItems = [];
    for (const item of all) {
      const fullPath = `${item.asset_folder || item.public_id}${item.format ? `.${item.format}` : ''}`;
      const relativeToRoot = fullPath.startsWith(`${ROOT}/`) ? fullPath.slice(ROOT.length + 1) : fullPath;
      const prefixPath = requestedPrefix ? `${requestedPrefix}/` : '';
      const relative = relativeToRoot.startsWith(prefixPath)
        ? relativeToRoot.slice(prefixPath.length)
        : relativeToRoot;
      const parts = relative.split('/');
      if (parts.length > 1) {
        const folderName = parts[0];
        folders.set(folderName, { name: folderName, path: [requestedPrefix, folderName].filter(Boolean).join('/') });
      } else if (item.kind === 'image' && IMAGE_EXT.test(fullPath)) {
        imageItems.push({ name: parts[0], path: [requestedPrefix, parts[0]].filter(Boolean).join('/'), url: item.secure_url });
      } else if (item.kind === 'video' && VIDEO_EXT.test(fullPath)) {
        videoItems.push({ name: parts[0], path: [requestedPrefix, parts[0]].filter(Boolean).join('/'), url: item.secure_url });
      }
    }
    const natural = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });
    const sortByName = (a, b) => natural.compare(a.name, b.name);
    return res.status(200).json({
      folders: [...folders.values()].sort(sortByName),
      images: imageItems.sort(sortByName),
      videos: videoItems.sort(sortByName),
    });
  } catch (error) {
    return res.status(502).json({ error: 'Falha ao consultar Cloudinary', detail: String(error.message || error).slice(0, 500) });
  }
}
