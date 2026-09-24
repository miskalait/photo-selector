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
