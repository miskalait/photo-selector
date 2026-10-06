import {
  getFolderIdFromLink,
  listJpegFilesInFolder,
} from './googleDrive.js';

const folderForm = document.querySelector('#folder-form');
const folderLinkInput = document.querySelector('#folder-link');
const connectButton = document.querySelector('#connect-button');
const reconnectButton = document.querySelector('#reconnect-button');
const localPhotoInput = document.querySelector('#local-photo-input');
const localPhotoButton = document.querySelector('#local-photo-button');
const connectionStatus = document.querySelector('#connection-status');
const gallerySection = document.querySelector('#gallery-section');
const folderNameLabel = document.querySelector('#folder-name');
const photoCountLabel = document.querySelector('#photo-count');
const photoGrid = document.querySelector('#photo-grid');
const selectionCount = document.querySelector('#selection-count');
const selectionEmpty = document.querySelector('#selection-empty');
const selectedPhotoList = document.querySelector('#selected-photo-list');
const copyListButton = document.querySelector('#copy-list-button');
const whatsappButton = document.querySelector('#whatsapp-button');
const shareStatus = document.querySelector('#share-status');
const photoDialog = document.querySelector('#photo-dialog');
const dialogFilename = document.querySelector('#dialog-filename');
const dialogPosition = document.querySelector('#dialog-position');
const dialogImage = document.querySelector('#dialog-image');
const dialogDriveFrame = document.querySelector('#dialog-drive-frame');
const dialogOpenOriginal = document.querySelector('#dialog-open-original');
const closeDialogButton = document.querySelector('#close-dialog-button');
const dialogPreviousButton = document.querySelector('#dialog-previous-button');
const dialogNextButton = document.querySelector('#dialog-next-button');
const dialogYesButton = document.querySelector('#dialog-yes-button');
const dialogNoButton = document.querySelector('#dialog-no-button');

let currentFolderId = '';
let currentFolderResourceKey = '';
let currentFolderName = '';
let photos = [];
let selectedPhotoIds = new Set();
let activeFilter = 'ALL';
let activeDialogPhotoId = '';
let imageObserver = null;
const pendingPhotoLoads = new Map();

folderForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await connectFolder();
});

localPhotoButton.addEventListener('click', () => localPhotoInput.click());

localPhotoInput.addEventListener('change', (event) => {
  loadLocalPhotos(event.target.files);
  localPhotoInput.value = '';
});

reconnectButton.addEventListener('click', async () => {
  if (!currentFolderId) {
    return;
  }

  await connectFolder({ reconnect: true });
});

document.querySelector('.filter-buttons').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');

  if (!button) {
    return;
  }

  activeFilter = button.dataset.filter;

  for (const filterButton of document.querySelectorAll('[data-filter]')) {
    const isActive = filterButton === button;
    filterButton.classList.toggle('is-active', isActive);
    filterButton.setAttribute('aria-pressed', String(isActive));
  }

  renderGallery();
});

photoGrid.addEventListener('click', (event) => {
  const choiceButton = event.target.closest('[data-choice]');

  if (choiceButton) {
    setPhotoChoice(choiceButton.dataset.photoId, choiceButton.dataset.choice === 'YES');
    return;
  }

  const previewButton = event.target.closest('[data-preview-photo]');

  if (previewButton) {
    openPhotoPreview(previewButton.dataset.previewPhoto);
  }
});

selectedPhotoList.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-photo]');

  if (removeButton) {
    setPhotoChoice(removeButton.dataset.removePhoto, false);
  }
});

copyListButton.addEventListener('click', async () => {
  try {
    await copyText(buildSelectionMessage());
    setShareStatus('Filename list copied. You can paste it into a message.', 'success');
  } catch {
    setShareStatus('Copy was blocked by the browser. Select the filenames below and copy them manually.', 'error');
  }
});

whatsappButton.addEventListener('click', () => {
  const whatsappUrl = new URL('https://wa.me/');
  whatsappUrl.searchParams.set('text', buildSelectionMessage());
  window.open(whatsappUrl.toString(), '_blank', 'noopener,noreferrer');
  setShareStatus('WhatsApp opened with your selected filenames. Review the message and tap Send.', 'success');
});

closeDialogButton.addEventListener('click', () => photoDialog.close());
dialogYesButton.addEventListener('click', () => {
  setPhotoChoice(activeDialogPhotoId, true);
});
dialogNoButton.addEventListener('click', () => {
  setPhotoChoice(activeDialogPhotoId, false);
});

dialogPreviousButton.addEventListener('click', () => moveDialogPhoto(-1));
dialogNextButton.addEventListener('click', () => moveDialogPhoto(1));

photoDialog.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveDialogPhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

dialogImage.addEventListener('error', () => {
  dialogFilename.dataset.loading = 'false';
  setConnectionStatus('Could not display this local photo.', 'error');
});

photoDialog.addEventListener('click', (event) => {
  if (event.target === photoDialog) {
    photoDialog.close();
  }
});

window.addEventListener('beforeunload', releasePreviewUrls);

async function connectFolder({ reconnect = false } = {}) {
  const folderLink = folderLinkInput.value.trim();
  let folderReference;

  try {
    folderReference = reconnect && currentFolderId
      ? { id: currentFolderId, resourceKey: currentFolderResourceKey }
      : getFolderIdFromLink(folderLink);
  } catch (error) {
    setConnectionStatus(error.message, 'error');
    return;
  }

  setConnectionBusy(true);
  setConnectionStatus('Checking the public Drive folder...');

  try {
    setConnectionStatus('Loading JPEG previews from Google Drive...');
    const folderData = await listJpegFilesInFolder(folderReference);
    const folderId = folderReference.id;

    if (folderId !== currentFolderId) {
      selectedPhotoIds.clear();
    }

    releasePreviewUrls();
    pendingPhotoLoads.clear();
    currentFolderId = folderId;
    currentFolderResourceKey = folderReference.resourceKey ?? '';
    currentFolderName = folderData.folder.name;
    photos = folderData.files.map((file) => ({ ...file, previewError: '' }));
    selectedPhotoIds = new Set(
      [...selectedPhotoIds].filter((photoId) => photos.some((photo) => photo.id === photoId)),
    );
    folderNameLabel.textContent = currentFolderName;
    gallerySection.hidden = false;
    reconnectButton.hidden = false;
    activeFilter = 'ALL';

    for (const filterButton of document.querySelectorAll('[data-filter]')) {
      const isActive = filterButton.dataset.filter === activeFilter;
      filterButton.classList.toggle('is-active', isActive);
      filterButton.setAttribute('aria-pressed', String(isActive));
    }

    renderGallery();
    renderSelection();
    setConnectionStatus(
      photos.length === 0
        ? 'Folder connected, but it does not contain any JPEG previews.'
        : `Connected. Found ${photos.length} JPEG ${photos.length === 1 ? 'preview' : 'previews'}.`,
      photos.length === 0 ? 'error' : 'success',
    );
  } catch (error) {
    setConnectionStatus(error instanceof Error ? error.message : 'Could not connect to the Drive folder.', 'error');
  } finally {
    setConnectionBusy(false);
  }
}

function loadLocalPhotos(fileList) {
  if (!fileList?.length) {
    return;
  }

  const localFiles = [...fileList].filter((file) =>
    file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name),
  );

  if (localFiles.length === 0) {
    setConnectionStatus('Choose one or more JPEG preview files to start a local test.', 'error');
    return;
  }

  releasePreviewUrls();
  pendingPhotoLoads.clear();
  currentFolderId = '';
  currentFolderName = 'Local test photos';
  selectedPhotoIds.clear();
  photos = localFiles.map((file, index) => ({
    id: `local-${index}-${file.name}-${file.size}-${file.lastModified}`,
    name: file.name,
    mimeType: 'image/jpeg',
    localFile: file,
    previewUrl: '',
    previewError: '',
  }));
  folderNameLabel.textContent = currentFolderName;
  gallerySection.hidden = false;
  reconnectButton.hidden = true;
  activeFilter = 'ALL';

  for (const filterButton of document.querySelectorAll('[data-filter]')) {
    const isActive = filterButton.dataset.filter === activeFilter;
    filterButton.classList.toggle('is-active', isActive);
    filterButton.setAttribute('aria-pressed', String(isActive));
  }

  renderGallery();
  renderSelection();
  setConnectionStatus(
    `${photos.length} local JPEG ${photos.length === 1 ? 'preview is' : 'previews are'} ready. Nothing was uploaded.`,
    'success',
  );
}

function renderGallery() {
  imageObserver?.disconnect();
  imageObserver = createImageObserver();

  const visiblePhotos = photos.filter((photo) => {
    if (activeFilter === 'YES') {
      return selectedPhotoIds.has(photo.id);
    }

    if (activeFilter === 'NO') {
      return !selectedPhotoIds.has(photo.id);
    }

    return true;
  });

  photoCountLabel.textContent = `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} - ${selectedPhotoIds.size} selected`;
  photoGrid.replaceChildren();

  if (visiblePhotos.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'selection-empty';
    emptyMessage.textContent = activeFilter === 'YES'
      ? 'No photos selected yet.'
      : 'No photos to show in this filter.';
    photoGrid.append(emptyMessage);
    return;
  }

  for (const photo of visiblePhotos) {
    const card = createPhotoCard(photo);
    photoGrid.append(card);
    const image = card.querySelector('img');

    if (photo.previewUrl) {
      image.src = photo.previewUrl;
      card.classList.add('is-loaded');
    } else if (imageObserver) {
      imageObserver.observe(image);
    } else {
      queuePreviewLoad(photo, image);
    }
  }
}

function createPhotoCard(photo) {
  const isSelected = selectedPhotoIds.has(photo.id);
  const card = document.createElement('article');
  card.className = `photo-card${photo.previewError ? ' has-image-error' : ''}`;
  card.setAttribute('role', 'listitem');

  const previewButton = document.createElement('button');
  previewButton.className = 'preview-open-button';
  previewButton.type = 'button';
  previewButton.dataset.previewPhoto = photo.id;
  previewButton.setAttribute('aria-label', `Open larger preview of ${photo.name}`);

  const image = document.createElement('img');
  image.alt = `Preview of ${photo.name}`;
  image.dataset.fileId = photo.id;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    if (useFallbackPreview(image, photo)) return;

    photo.previewError = 'Could not load this preview. Check that the JPEG is public.';
    const parentCard = image.closest('.photo-card');
    parentCard?.classList.add('has-image-error');
    const message = parentCard?.querySelector('.image-placeholder');
    if (message) message.textContent = photo.previewError;
  });
  previewButton.append(image);

  const placeholder = document.createElement('span');
  placeholder.className = 'image-placeholder';
  placeholder.textContent = photo.previewError || 'Preview loads as you browse';
  previewButton.append(placeholder);

  const footer = document.createElement('div');
  footer.className = 'photo-card-footer';

  const filename = document.createElement('span');
  filename.className = 'photo-filename';
  filename.title = photo.name;
  filename.textContent = photo.name;

  const choices = document.createElement('div');
  choices.className = 'choice-row';

  for (const [choice, label] of [['YES', 'Yes'], ['NO', 'No']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `choice-button choice-${choice.toLowerCase()}`;
    button.classList.add('choice-icon');
    button.dataset.choice = choice;
    button.dataset.photoId = photo.id;
    button.setAttribute('aria-pressed', String(choice === (isSelected ? 'YES' : 'NO')));
    button.textContent = choice === 'YES' ? '\u{1F44D}\uFE0E' : '\u{1F44E}\uFE0E';
    button.setAttribute('aria-label', `${label}, ${photo.name}`);
    button.title = choice === 'YES' ? 'Thumbs up: select this photo' : 'Thumbs down: do not select this photo';
    choices.append(button);
  }

  footer.append(filename, choices);
  card.append(previewButton, footer);

  return card;
}

function useFallbackPreview(imageElement, photo) {
  if (!photo?.fallbackPreviewUrls?.length) {
    return false;
  }

  photo.previewFallbackIndex ??= 0;
  const fallbackUrl = photo.fallbackPreviewUrls[photo.previewFallbackIndex];

  if (!fallbackUrl) return false;

  photo.previewFallbackIndex += 1;
  photo.previewUrl = fallbackUrl;
  imageElement.src = fallbackUrl;
  return true;
}

function createImageObserver() {
  if (!('IntersectionObserver' in window)) {
    return null;
  }

  return new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        const photo = photos.find((item) => item.id === entry.target.dataset.fileId);

        if (photo) {
          queuePreviewLoad(photo, entry.target);
        }
      }
    }
  }, { rootMargin: '450px 0px' });
}

function queuePreviewLoad(photo, imageElement) {
  if (photo.previewUrl) {
    imageElement.src = photo.previewUrl;
    imageElement.closest('.photo-card')?.classList.add('is-loaded');
    return;
  }

  if (photo.previewError) {
    return;
  }

  const previewPromise = getPreviewUrl(photo);
  previewPromise
    .then((previewUrl) => showPreview(imageElement, previewUrl))
    .catch((error) => {
      photo.previewError = error.message;
      const card = imageElement.closest('.photo-card');

      if (card) {
        card.classList.add('has-image-error');
        card.querySelector('.image-placeholder').textContent = error.message;
      }

      if (error.message.includes('expired')) {
        setConnectionStatus(error.message, 'error');
      }
    })
    .catch(() => {});
}

function getPreviewUrl(photo) {
  if (photo.previewUrl) {
    return Promise.resolve(photo.previewUrl);
  }

  const existingLoad = pendingPhotoLoads.get(photo.id);

  if (existingLoad) {
    return existingLoad;
  }

  let previewPromise;
  if (!photo.localFile) {
    return Promise.reject(new Error('This photo has no preview link.'));
  }

  const imageBlob = Promise.resolve(photo.localFile);
  previewPromise = imageBlob
    .then((blob) => {
      if (!photos.includes(photo)) {
        throw new Error('The gallery changed before this preview loaded.');
      }

      photo.previewUrl = URL.createObjectURL(blob);
      return photo.previewUrl;
    })
    .finally(() => {
      if (pendingPhotoLoads.get(photo.id) === previewPromise) {
        pendingPhotoLoads.delete(photo.id);
      }
    });

  pendingPhotoLoads.set(photo.id, previewPromise);
  return previewPromise;
}

function showPreview(imageElement, previewUrl) {
  if (!imageElement.isConnected) {
    return;
  }

  imageElement.src = previewUrl;
  imageElement.closest('.photo-card')?.classList.add('is-loaded');
}

async function openPhotoPreview(photoId) {
  const photo = photos.find((item) => item.id === photoId);

  if (!photo) {
    return;
  }

  activeDialogPhotoId = photoId;
  const photoIndex = photos.findIndex((item) => item.id === photo.id);
  dialogFilename.textContent = photo.name;
  dialogPosition.textContent = `${photoIndex + 1} of ${photos.length}`;
  dialogImage.alt = `Preview of ${photo.name}`;
  dialogImage.removeAttribute('src');
  dialogImage.hidden = true;
  dialogDriveFrame.removeAttribute('src');
  dialogDriveFrame.hidden = true;
  dialogOpenOriginal.hidden = !photo.driveViewUrl;
  if (photo.driveViewUrl) dialogOpenOriginal.href = photo.driveViewUrl;
  dialogFilename.dataset.loading = 'true';
  dialogYesButton.setAttribute('aria-pressed', String(selectedPhotoIds.has(photo.id)));
  dialogNoButton.setAttribute('aria-pressed', String(!selectedPhotoIds.has(photo.id)));

  if (!photoDialog.open) {
    photoDialog.showModal();
  }

  if (photo.drivePreviewUrl || photo.previewUrl) {
    showDialogPreview(photo);
    return;
  }

  try {
    await getPreviewUrl(photo);

    if (activeDialogPhotoId === photo.id) {
      showDialogPreview(photo);
    }
  } catch (error) {
    if (activeDialogPhotoId === photo.id) {
      dialogFilename.dataset.loading = 'false';
      setConnectionStatus(error.message, 'error');
    }
  }
}

function showDialogPreview(photo) {
  if (photo.drivePreviewUrl) {
    dialogDriveFrame.src = photo.drivePreviewUrl;
    dialogDriveFrame.hidden = false;
    dialogImage.hidden = true;
  } else {
    dialogImage.src = photo.previewUrl;
    dialogImage.hidden = false;
  }
  dialogFilename.dataset.loading = 'false';
}

function moveDialogPhoto(direction) {
  if (!activeDialogPhotoId || photos.length < 2) return;

  const currentIndex = photos.findIndex((photo) => photo.id === activeDialogPhotoId);
  if (currentIndex < 0) return;

  const nextIndex = (currentIndex + direction + photos.length) % photos.length;
  openPhotoPreview(photos[nextIndex].id);
}

function setPhotoChoice(photoId, isSelected) {
  if (!photoId) {
    return;
  }

  if (isSelected) {
    selectedPhotoIds.add(photoId);
  } else {
    selectedPhotoIds.delete(photoId);
  }

  renderGallery();
  renderSelection();

  if (photoDialog.open && activeDialogPhotoId === photoId) {
    dialogYesButton.setAttribute('aria-pressed', String(isSelected));
    dialogNoButton.setAttribute('aria-pressed', String(!isSelected));
  }
}

function renderSelection() {
  const selectedPhotos = photos
    .filter((photo) => selectedPhotoIds.has(photo.id))
    .sort((first, second) => first.name.localeCompare(second.name, undefined, { numeric: true, sensitivity: 'base' }));

  selectionCount.textContent = `${selectedPhotos.length} ${selectedPhotos.length === 1 ? 'photo' : 'photos'}`;
  selectionEmpty.hidden = selectedPhotos.length > 0;
  selectedPhotoList.replaceChildren();

  for (const photo of selectedPhotos) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    const removeButton = document.createElement('button');
    name.textContent = photo.name;
    removeButton.type = 'button';
    removeButton.className = 'remove-choice-button';
    removeButton.dataset.removePhoto = photo.id;
    removeButton.textContent = 'Remove';
    item.append(name, removeButton);
    selectedPhotoList.append(item);
  }

  const hasSelection = selectedPhotos.length > 0;
  copyListButton.disabled = !hasSelection;
  whatsappButton.disabled = !hasSelection;
  photoCountLabel.textContent = `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'} - ${selectedPhotos.length} selected`;
}

function buildSelectionMessage() {
  const selectedNames = photos
    .filter((photo) => selectedPhotoIds.has(photo.id))
    .sort((first, second) => first.name.localeCompare(second.name, undefined, { numeric: true, sensitivity: 'base' }))
    .map((photo) => photo.name);

  return [
    `Selected photos for editing (${selectedNames.length})`,
    `Gallery: ${currentFolderName}`,
    '',
    ...selectedNames,
  ].join('\n');
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const temporaryInput = document.createElement('textarea');
  temporaryInput.value = value;
  temporaryInput.style.position = 'fixed';
  temporaryInput.style.opacity = '0';
  document.body.append(temporaryInput);
  temporaryInput.select();
  const copied = document.execCommand('copy');
  temporaryInput.remove();

  if (!copied) {
    throw new Error('Clipboard access is unavailable.');
  }
}

function setConnectionBusy(isBusy) {
  connectButton.disabled = isBusy;
  reconnectButton.disabled = isBusy;
  localPhotoButton.disabled = isBusy;
  connectButton.textContent = isBusy ? 'Loading...' : 'Load public folder';
}

function setConnectionStatus(message, kind = '') {
  connectionStatus.textContent = message;
  connectionStatus.dataset.kind = kind;
}

function setShareStatus(message, kind = '') {
  shareStatus.textContent = message;
  shareStatus.dataset.kind = kind;
}

function releasePreviewUrls() {
  imageObserver?.disconnect();

  for (const photo of photos) {
    if (photo.previewUrl) {
      URL.revokeObjectURL(photo.previewUrl);
      photo.previewUrl = '';
    }
  }
}
