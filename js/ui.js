export function renderPhotoGrid(photos) {
  const photoGrid = document.querySelector('#photo-grid');
  const photoCards = document.createDocumentFragment();

  for (const photo of photos) {
    const card = document.createElement('article');
    const thumbnail = document.createElement('img');
    const fileName = document.createElement('p');

    card.className = 'photo-card';
    card.setAttribute('role', 'listitem');

    thumbnail.src = photo.previewUrl;
    thumbnail.alt = `Preview of ${photo.file.name}`;
    thumbnail.loading = 'lazy';
    thumbnail.decoding = 'async';

    fileName.className = 'photo-name';
    fileName.textContent = photo.file.name;
    fileName.title = photo.file.name;

    card.append(thumbnail, fileName);
    photoCards.append(card);
  }

  photoGrid.replaceChildren(photoCards);
  photoGrid.hidden = photos.length === 0;
}

export function updateSelectionSummary(totalCount, addedCount, unsupportedCount) {
  const countLabel = totalCount === 1 ? 'photo' : 'photos';
  const selectionCount = document.querySelector('#selection-count');
  const selectionMessage = document.querySelector('#selection-message');

  selectionCount.textContent = `${totalCount} ${countLabel}`;

  if (addedCount === 0 && unsupportedCount === 0) {
    return;
  }

  if (addedCount === 0 && unsupportedCount > 0) {
    selectionMessage.textContent = totalCount > 0
      ? 'No new supported photos added. Choose JPEG, PNG, or WebP files.'
      : 'No supported photos found. Choose JPEG, PNG, or WebP files.';
    return;
  }

  const addedLabel = addedCount === 1 ? 'photo' : 'photos';
  let message = `${addedCount} ${addedLabel} added. Your selection stays in this browser.`;

  if (unsupportedCount > 0) {
    const skippedLabel = unsupportedCount === 1 ? 'file' : 'files';
    message += ` Skipped ${unsupportedCount} unsupported ${skippedLabel}.`;
  }

  selectionMessage.textContent = message;
}

export function setDropZoneActive(isActive) {
  const uploadPanel = document.querySelector('.upload-panel');
  uploadPanel.classList.toggle('is-dragging', isActive);
}
