import { getSupportedImageFiles } from './imageLoader.js';
import {
  renderPhotoGrid,
  setDropZoneActive,
  updateSelectionSummary,
} from './ui.js';

const photoInput = document.querySelector('#photo-input');
const choosePhotosButton = document.querySelector('#choose-photos');
const uploadPanel = document.querySelector('.upload-panel');

// Keep the original files in memory for later analysis and export steps.
const selectedPhotos = [];
const selectedFileKeys = new Set();

function getFileKey(file) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

function addSelectedFiles(fileList) {
  const { supportedFiles, unsupportedCount } = getSupportedImageFiles(fileList);
  let addedCount = 0;

  for (const file of supportedFiles) {
    const fileKey = getFileKey(file);

    if (!selectedFileKeys.has(fileKey)) {
      selectedFileKeys.add(fileKey);
      selectedPhotos.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
      addedCount += 1;
    }
  }

  updateSelectionSummary(selectedPhotos.length, addedCount, unsupportedCount);
  renderPhotoGrid(selectedPhotos);
}

choosePhotosButton.addEventListener('click', () => {
  photoInput.click();
});

photoInput.addEventListener('change', (event) => {
  addSelectedFiles(event.target.files);

  // Let the same files be selected again later if they were removed or changed.
  photoInput.value = '';
});

uploadPanel.addEventListener('dragover', (event) => {
  event.preventDefault();
  setDropZoneActive(true);
});

uploadPanel.addEventListener('dragleave', (event) => {
  if (!uploadPanel.contains(event.relatedTarget)) {
    setDropZoneActive(false);
  }
});

uploadPanel.addEventListener('drop', (event) => {
  event.preventDefault();
  setDropZoneActive(false);
  addSelectedFiles(event.dataTransfer.files);
});
