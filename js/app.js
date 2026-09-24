import { getSupportedImageFiles } from './imageLoader.js';
import { setDropZoneActive, updateSelectionSummary } from './ui.js';

const photoInput = document.querySelector('#photo-input');
const choosePhotosButton = document.querySelector('#choose-photos');
const uploadPanel = document.querySelector('.upload-panel');

// Keep the original files in memory for later analysis and export steps.
const selectedFiles = [];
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
      selectedFiles.push(file);
      addedCount += 1;
    }
  }

  updateSelectionSummary(selectedFiles.length, addedCount, unsupportedCount);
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
