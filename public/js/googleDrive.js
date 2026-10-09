import { GOOGLE_DRIVE_API_KEY } from './config.js';

const driveApiBaseUrl = 'https://www.googleapis.com/drive/v3';

export function getFolderIdFromLink(folderLink) {
  let url;

  try {
    url = new URL(folderLink);
  } catch {
    throw new Error('Paste a valid Google Drive folder link.');
  }

  if (!['drive.google.com', 'docs.google.com'].includes(url.hostname)) {
    throw new Error('The link must be a Google Drive folder link.');
  }

  const folderPathMatch = url.pathname.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  const folderId = folderPathMatch?.[1] ?? url.searchParams.get('id');

  if (!folderId) {
    throw new Error('I could not find a folder ID in that link. Copy the folder link from Google Drive.');
  }

  return { id: folderId, resourceKey: url.searchParams.get('resourcekey') ?? '' };
}

export async function listJpegFilesInFolder(folderReference) {
  if (!GOOGLE_DRIVE_API_KEY || GOOGLE_DRIVE_API_KEY.startsWith('YOUR_')) {
    throw new Error('Add your Google Drive API key in js/config.js first.');
  }

  const { id: folderId, resourceKey: folderResourceKey = '' } = typeof folderReference === 'string'
    ? { id: folderReference }
    : folderReference;
  const folder = await driveApiRequest(`${driveApiBaseUrl}/files/${encodeURIComponent(folderId)}`, {
    fields: 'id,name,mimeType,resourceKey',
    resourceKey: folderResourceKey,
    resourceKeyFileId: folderId,
  });

  if (folder.mimeType !== 'application/vnd.google-apps.folder') {
    throw new Error('That Drive link does not point to a folder.');
  }

  const files = [];
  let pageToken = '';

  do {
    const parameters = {
      q: `'${folderId}' in parents and trashed = false and mimeType = 'image/jpeg'`,
      pageSize: '1000',
      orderBy: 'name',
      fields: 'nextPageToken,files(id,name,mimeType,size,resourceKey,webViewLink)',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
      resourceKey: folderResourceKey,
      resourceKeyFileId: folderId,
    };

    if (pageToken) parameters.pageToken = pageToken;

    const response = await driveApiRequest(`${driveApiBaseUrl}/files`, parameters);
    files.push(...(response.files ?? []));
    pageToken = response.nextPageToken ?? '';
  } while (pageToken);

  const naturalOrder = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  return {
    folder,
    files: files
      .filter((file) => /\.jpe?g$/i.test(file.name))
      .sort((first, second) => naturalOrder.compare(first.name, second.name))
      .map((file) => {
        const driveViewUrl = file.webViewLink || buildDriveViewUrl(file);
        const drivePreviewUrl = buildDrivePreviewUrl(file, driveViewUrl);
        const thumbnailUrl = buildThumbnailUrl(file);

        return {
          ...file,
          previewUrl: thumbnailUrl,
          drivePreviewUrl,
        };
      }),
  };
}

function buildDriveViewUrl(file) {
  const url = new URL(`https://drive.google.com/file/d/${encodeURIComponent(file.id)}/view`);
  if (file.resourceKey) url.searchParams.set('resourcekey', file.resourceKey);
  return url.toString();
}

function buildDrivePreviewUrl(file, viewUrl) {
  const url = new URL(viewUrl);
  url.pathname = url.pathname.replace(/\/view\/?$/, '/preview');
  if (!url.pathname.endsWith('/preview')) {
    url.pathname = `/file/d/${encodeURIComponent(file.id)}/preview`;
  }
  return url.toString();
}

function buildThumbnailUrl(file) {
  const url = new URL('https://drive.google.com/thumbnail');
  url.searchParams.set('id', file.id);
  url.searchParams.set('sz', 'w1600');
  if (file.resourceKey) url.searchParams.set('resourcekey', file.resourceKey);
  return url.toString();
}

async function driveApiRequest(endpoint, parameters) {
  const url = new URL(endpoint);
  const resourceKey = parameters.resourceKey;
  const resourceKeyFileId = parameters.resourceKeyFileId;

  for (const [key, value] of Object.entries(parameters)) {
    if (key !== 'resourceKey' && key !== 'resourceKeyFileId' && value !== '') url.searchParams.set(key, value);
  }
  url.searchParams.set('key', GOOGLE_DRIVE_API_KEY);

  const headers = {};
  if (resourceKey) {
    headers['X-Goog-Drive-Resource-Keys'] = `${resourceKeyFileId}/${resourceKey}`;
  }

  const response = await fetch(url, { headers });

  if (!response.ok) {
    let detail = '';
    try {
      detail = (await response.json()).error?.message ?? '';
    } catch {
      // Use a concise app-specific error if Google returns a non-JSON response.
    }

    if (response.status === 403 || response.status === 404) {
      const resourceKeyHint = folderResourceKey
        ? ''
        : ' If the link includes a resourcekey parameter, paste the complete link.';
      throw new Error(`We couldn't access this folder. Ask the photographer to check that the link is correct and the folder is shared with Anyone with the link as Viewer.${resourceKeyHint}`);
    }

    if (response.status === 429 || response.status >= 500) {
      throw new Error('Google Drive is temporarily unavailable. Please wait a moment and try again.');
    }

    throw new Error('We couldn\'t load this folder. Check the link and try again. Contact the photographer if the problem continues.');
  }

  return response.json();
}
