import { getSupportedImageFiles } from './imageLoader.js';
import {
  renderPhotoGrid,
  showCheckReviewComplete,
  showCheckReviewPhoto,
  setDropZoneActive,
  showPhotoDetails,
  updateAnalysisProgress,
  updateResultSummary,
  updateSelectionSummary,
} from './ui.js';
import { analyzeImage } from './imageAnalysis.js';
import {
  createDefaultSettings,
  loadSettings,
  resetSavedSettings,
  saveSettings,
} from './settings.js';
import { classifyImage } from './scoring.js';
import { createCategorizedZip, downloadZip } from './zipExporter.js';

const photoInput = document.querySelector('#photo-input');
const choosePhotosButton = document.querySelector('#choose-photos');
const analyzeButton = document.querySelector('#analyze-button');
const uploadPanel = document.querySelector('.upload-panel');
const photoGrid = document.querySelector('#photo-grid');
const detailDialog = document.querySelector('#photo-detail-dialog');
const closeDetailsButton = document.querySelector('#close-details');
const useAutomaticButton = document.querySelector('#use-automatic-classification');
const reviewCheckButton = document.querySelector('#review-check-button');
const checkReviewDialog = document.querySelector('#check-review-dialog');
const settingsForm = document.querySelector('#settings-form');
const settingsStatus = document.querySelector('#settings-status');
const resetSettingsButton = document.querySelector('#reset-settings');
const resultSummary = document.querySelector('#result-summary');
const exportButton = document.querySelector('#export-button');
const exportScope = document.querySelector('#export-scope');
const exportStatus = document.querySelector('#export-status');

// Keep the original files in memory for later analysis and export steps.
const selectedPhotos = [];
const selectedFileKeys = new Set();
let currentSettings = loadSettings();
let activeFilter = 'ALL';
let activeDetailPhoto = null;
let checkReviewQueue = [];
let checkReviewIndex = 0;
let isAnalyzing = false;

function renderCurrentResults() {
  updateResultSummary(selectedPhotos, activeFilter);
  renderPhotoGrid(selectedPhotos, activeFilter);
}

function updateSettingsForm(settings) {
  document.querySelector('#too-dark').value = settings.exposure.tooDark;
  document.querySelector('#too-bright').value = settings.exposure.tooBright;
  document.querySelector('#shadow-clipping').value = settings.clipping.shadowPercent;
  document.querySelector('#highlight-clipping').value = settings.clipping.highlightPercent;
  document.querySelector('#sharpness-limit').value = settings.sharpness.badBelow;
  document.querySelector('#needs-editing-count').value =
    settings.classification.needsEditingIssueCount;
}

function readSettingsForm() {
  return {
    ...currentSettings,
    exposure: {
      ...currentSettings.exposure,
      tooDark: Number(document.querySelector('#too-dark').value),
      tooBright: Number(document.querySelector('#too-bright').value),
    },
    clipping: {
      ...currentSettings.clipping,
      shadowPercent: Number(document.querySelector('#shadow-clipping').value),
      highlightPercent: Number(document.querySelector('#highlight-clipping').value),
    },
    sharpness: {
      ...currentSettings.sharpness,
      badBelow: Number(document.querySelector('#sharpness-limit').value),
    },
    classification: {
      ...currentSettings.classification,
      needsEditingIssueCount: Number(document.querySelector('#needs-editing-count').value),
    },
  };
}

function reclassifyAnalyzedImages() {
  let reclassifiedCount = 0;

  for (const photo of selectedPhotos) {
    if (photo.metrics) {
      photo.automaticClassification = classifyImage(photo.metrics, currentSettings);
      photo.classification = getEffectiveClassification(photo);
      reclassifiedCount += 1;
    }
  }

  renderCurrentResults();
  return reclassifiedCount;
}

function getEffectiveClassification(photo) {
  if (photo.manualClassification) {
    return {
      category: photo.manualClassification,
      issues: photo.automaticClassification?.issues ?? [],
      isManual: true,
    };
  }

  return photo.automaticClassification;
}

function setManualClassification(photo, category) {
  if (!photo?.metrics) {
    return false;
  }

  photo.manualClassification = category;
  photo.classification = getEffectiveClassification(photo);
  renderCurrentResults();
  return true;
}

function applyManualClassification(category) {
  if (!setManualClassification(activeDetailPhoto, category)) {
    return;
  }

  showPhotoDetails(activeDetailPhoto);
}

function restoreAutomaticClassification() {
  if (!activeDetailPhoto) {
    return;
  }

  delete activeDetailPhoto.manualClassification;
  activeDetailPhoto.classification = activeDetailPhoto.automaticClassification;
  renderCurrentResults();
  showPhotoDetails(activeDetailPhoto);
}

function beginCheckReview() {
  checkReviewQueue = selectedPhotos.filter(
    (photo) => photo.classification?.category === 'CHECK',
  );
  checkReviewIndex = 0;

  if (checkReviewQueue.length > 0) {
    showCurrentReviewImage();
  }
}

function showCurrentReviewImage() {
  if (checkReviewIndex >= checkReviewQueue.length) {
    showCheckReviewComplete();
    return;
  }

  showCheckReviewPhoto(
    checkReviewQueue[checkReviewIndex],
    checkReviewIndex,
    checkReviewQueue.length,
  );
}

function moveReviewTo(index) {
  if (index < 0) {
    return;
  }

  checkReviewIndex = index;
  showCurrentReviewImage();
}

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
  renderCurrentResults();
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
      photo.metrics = await analyzeImage(photo.file, currentSettings);
      photo.automaticClassification = classifyImage(photo.metrics, currentSettings);
      photo.classification = getEffectiveClassification(photo);
      photo.analysisError = false;
    } catch (error) {
      photo.analysisError = true;
    }

    updateAnalysisProgress(index + 1, photosToAnalyze.length);

    // Give the browser a chance to paint the updated progress between photos.
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  renderCurrentResults();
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

exportButton.addEventListener('click', async () => {
  const categorizedPhotos = selectedPhotos
    .filter((photo) => photo.classification?.category)
    .map((photo) => ({ file: photo.file, category: photo.classification.category }));
  const scope = exportScope.value;
  const scopeLabel = scope === 'ALL' ? 'all categories' : `${scope.replace('_', ' ')} images`;

  exportButton.disabled = true;
  exportScope.disabled = true;
  exportStatus.textContent = `Preparing ${scopeLabel} for ZIP export...`;

  try {
    const zipBlob = await createCategorizedZip(
      categorizedPhotos,
      scope,
      (completed, total, fileName) => {
        exportStatus.textContent = `Preparing image ${completed} of ${total}: ${fileName}`;
      },
    );

    downloadZip(zipBlob);
    exportStatus.textContent = 'ZIP download started. Original image files are included without recompression.';
  } catch (error) {
    exportStatus.textContent = error instanceof Error
      ? `Could not create ZIP: ${error.message}`
      : 'Could not create ZIP. Please try a smaller selection.';
  } finally {
    exportButton.disabled = false;
    exportScope.disabled = false;
  }
});

photoGrid.addEventListener('click', (event) => {
  const openButton = event.target.closest('[data-photo-index]');

  if (!openButton) {
    return;
  }

  activeDetailPhoto = selectedPhotos[Number(openButton.dataset.photoIndex)];

  if (activeDetailPhoto) {
    showPhotoDetails(activeDetailPhoto);
  }
});

detailDialog.addEventListener('click', (event) => {
  const classificationButton = event.target.closest('[data-manual-classification]');

  if (classificationButton) {
    applyManualClassification(classificationButton.dataset.manualClassification);
  }
});

closeDetailsButton.addEventListener('click', () => {
  detailDialog.close();
});

useAutomaticButton.addEventListener('click', restoreAutomaticClassification);

reviewCheckButton.addEventListener('click', beginCheckReview);

checkReviewDialog.addEventListener('click', (event) => {
  const classificationButton = event.target.closest('[data-review-classification]');

  if (!classificationButton) {
    return;
  }

  const currentPhoto = checkReviewQueue[checkReviewIndex];

  if (setManualClassification(currentPhoto, classificationButton.dataset.reviewClassification)) {
    moveReviewTo(checkReviewIndex + 1);
  }
});

document.querySelector('#review-previous').addEventListener('click', () => {
  moveReviewTo(checkReviewIndex - 1);
});

document.querySelector('#review-next').addEventListener('click', () => {
  moveReviewTo(checkReviewIndex + 1);
});

document.querySelector('#close-review').addEventListener('click', () => {
  checkReviewDialog.close();
});

document.querySelector('#finish-review').addEventListener('click', () => {
  checkReviewDialog.close();
});

checkReviewDialog.addEventListener('close', () => {
  checkReviewQueue = [];
  checkReviewIndex = 0;
});

resultSummary.addEventListener('click', (event) => {
  const filterButton = event.target.closest('[data-filter]');

  if (!filterButton) {
    return;
  }

  activeFilter = filterButton.dataset.filter;
  renderCurrentResults();
});

settingsForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const tooDarkInput = document.querySelector('#too-dark');
  const tooBrightInput = document.querySelector('#too-bright');
  const exposureLimitsAreInvalid = tooDarkInput.valueAsNumber >= tooBrightInput.valueAsNumber;

  tooBrightInput.setCustomValidity(
    exposureLimitsAreInvalid ? 'The too-bright value must be higher than the too-dark value.' : '',
  );

  if (!settingsForm.reportValidity()) {
    return;
  }

  currentSettings = readSettingsForm();
  const wasSaved = saveSettings(currentSettings);
  const reclassifiedCount = reclassifyAnalyzedImages();
  const saveMessage = wasSaved
    ? 'Settings saved in this browser.'
    : 'Settings applied for this session, but could not be saved in this browser.';
  const reclassificationMessage = reclassifiedCount > 0
    ? ` Reclassified ${reclassifiedCount} analyzed images without running image analysis again.`
    : '';

  settingsStatus.textContent = saveMessage + reclassificationMessage;
});

resetSettingsButton.addEventListener('click', () => {
  currentSettings = createDefaultSettings();
  updateSettingsForm(currentSettings);

  const wereDefaultsSaved = resetSavedSettings();
  const reclassifiedCount = reclassifyAnalyzedImages();
  const resetMessage = wereDefaultsSaved
    ? 'Default settings restored.'
    : 'Defaults applied for this session, but the saved settings could not be cleared.';
  const reclassificationMessage = reclassifiedCount > 0
    ? ` Reclassified ${reclassifiedCount} analyzed images without running image analysis again.`
    : '';

  settingsStatus.textContent = resetMessage + reclassificationMessage;
});

updateSettingsForm(currentSettings);
