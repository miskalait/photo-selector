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

    if (photo.classification) {
      const badge = document.createElement('p');
      const reasons = document.createElement('p');
      const className = photo.classification.category.toLowerCase().replace('_', '-');

      badge.className = `classification-badge classification-${className}`;
      badge.textContent = photo.classification.category.replace('_', ' ');
      reasons.className = 'classification-reasons';
      reasons.textContent = photo.classification.issues.length > 0
        ? `Flags: ${photo.classification.issues.join(', ')}`
        : 'No thresholds flagged';

      card.append(badge, reasons);
    }

    if (photo.metrics) {
      const metrics = document.createElement('div');
      metrics.className = 'photo-metrics';
      addMetric(metrics, 'Average brightness', photo.metrics.averageBrightness.toFixed(1));
      addMetric(metrics, 'Very dark pixels', formatPercent(photo.metrics.veryDarkPercent));
      addMetric(metrics, 'Very bright pixels', formatPercent(photo.metrics.veryBrightPercent));
      addMetric(metrics, 'Shadow clipping', formatPercent(photo.metrics.shadowClippingPercent));
      addMetric(metrics, 'Highlight clipping', formatPercent(photo.metrics.highlightClippingPercent));
      addMetric(metrics, 'Sharpness score', photo.metrics.sharpnessScore.toFixed(1));
      card.append(metrics);
    } else if (photo.analysisError) {
      const errorMessage = document.createElement('p');
      errorMessage.className = 'photo-analysis-error';
      errorMessage.textContent = 'Could not analyze this image.';
      card.append(errorMessage);
    }

    photoCards.append(card);
  }

  photoGrid.replaceChildren(photoCards);
  photoGrid.hidden = photos.length === 0;
}

function addMetric(container, label, value) {
  const row = document.createElement('p');
  const metricLabel = document.createElement('span');
  const metricValue = document.createElement('strong');

  metricLabel.textContent = label;
  metricValue.textContent = value;
  row.append(metricLabel, metricValue);
  container.append(row);
}

function formatPercent(value) {
  return `${value.toFixed(1)}%`;
}

export function updateSelectionSummary(totalCount, addedCount, unsupportedCount) {
  const countLabel = totalCount === 1 ? 'image' : 'images';
  const selectionCount = document.querySelector('#selection-count');
  const selectionMessage = document.querySelector('#selection-message');
  const analyzeButton = document.querySelector('#analyze-button');

  selectionCount.textContent = `${totalCount} ${countLabel}`;
  analyzeButton.disabled = totalCount === 0;

  if (addedCount > 0) {
    analyzeButton.textContent = 'Analyze images';
    document.querySelector('#analysis-progress').hidden = true;
    document.querySelector('#analysis-progress-bar').value = 0;
  }

  if (addedCount === 0 && unsupportedCount === 0) {
    return;
  }

  if (addedCount === 0 && unsupportedCount > 0) {
    selectionMessage.textContent = totalCount > 0
      ? 'No new supported images added. Choose JPEG, PNG, or WebP files.'
      : 'No supported images found. Choose JPEG, PNG, or WebP files.';
    return;
  }

  const addedLabel = addedCount === 1 ? 'image' : 'images';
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

export function updateAnalysisProgress(completedCount, totalCount, hasFinished = false) {
  const progressPanel = document.querySelector('#analysis-progress');
  const status = document.querySelector('#analysis-status');
  const count = document.querySelector('#analysis-count');
  const progressBar = document.querySelector('#analysis-progress-bar');
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  progressPanel.hidden = false;
  count.textContent = `${completedCount} / ${totalCount} · ${percent}%`;
  progressBar.value = percent;

  if (hasFinished) {
    status.textContent = 'Analysis complete';
  } else {
    status.textContent = 'Analyzing images locally...';
  }
}
