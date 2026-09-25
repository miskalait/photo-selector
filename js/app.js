import { getSupportedImageFiles } from './imageLoader.js';
import {
  renderPhotoGrid,
  setDropZoneActive,
  updateAnalysisProgress,
  updateSelectionSummary,
} from './ui.js';
import { analyzeImage } from './imageAnalysis.js';
import { DEFAULT_SETTINGS } from './settings.js';
import { classifyImage } from './scoring.js';

const photoInput = document.querySelector('#photo-input');
const choosePhotosButton = document.querySelector('#choose-photos');
const analyzeButton = document.querySelector('#analyze-button');
const uploadPanel = document.querySelector('.upload-panel');

// Keep the original files in memory for later analysis and export steps.
const selectedPhotos = [];
const selectedFileKeys = new Set();
let isAnalyzing = false;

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
  analyzeButton.disabled = selectedPhotos.every((photo) => photo.metrics);
}

async function analyzeSelectedPhotos() {
  if (isAnalyzing) {
    return;
  }

  const photosToAnalyze = selectedPhotos.filter((photo) => !photo.metrics);

  if (photosToAnalyze.length === 0) {
    return;
  }

  isAnalyzing = true;
  analyzeButton.disabled = true;
  choosePhotosButton.disabled = true;
  photoInput.disabled = true;
  updateAnalysisProgress(0, photosToAnalyze.length);

  for (let index = 0; index < photosToAnalyze.length; index += 1) {
    const photo = photosToAnalyze[index];

    try {
      photo.metrics = await analyzeImage(photo.file, DEFAULT_SETTINGS);
      photo.classification = classifyImage(photo.metrics, DEFAULT_SETTINGS);
      photo.analysisError = false;
    } catch (error) {
      photo.analysisError = true;
    }

    updateAnalysisProgress(index + 1, photosToAnalyze.length);

    // Give the browser a chance to paint the updated progress between photos.
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  renderPhotoGrid(selectedPhotos);
  updateAnalysisProgress(photosToAnalyze.length, photosToAnalyze.length, true);

  const hasPhotosToRetry = selectedPhotos.some((photo) => !photo.metrics);
  analyzeButton.disabled = !hasPhotosToRetry;
  analyzeButton.textContent = hasPhotosToRetry ? 'Retry failed images' : 'Analysis complete';
  choosePhotosButton.disabled = false;
  photoInput.disabled = false;
  isAnalyzing = false;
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

  if (isAnalyzing) {
    return;
  }

  addSelectedFiles(event.dataTransfer.files);
});

analyzeButton.addEventListener('click', analyzeSelectedPhotos);
