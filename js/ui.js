export function renderPhotoGrid(photos, activeFilter = 'ALL') {
  const photoGrid = document.querySelector('#photo-grid');
  const emptyMessage = document.querySelector('#filter-empty-message');
  const photoCards = document.createDocumentFragment();
  const visiblePhotos = activeFilter === 'ALL'
    ? photos
    : photos.filter((photo) => photo.classification?.category === activeFilter);

  for (const photo of visiblePhotos) {
    const card = document.createElement('article');
    const thumbnail = document.createElement('img');
    const fileName = document.createElement('p');
    const openButton = document.createElement('button');

    card.className = 'photo-card';
    card.setAttribute('role', 'listitem');

    openButton.className = 'photo-card-open';
    openButton.type = 'button';
    openButton.dataset.photoIndex = photos.indexOf(photo);
    openButton.setAttribute('aria-label', `View details for ${photo.file.name}`);

    thumbnail.src = photo.previewUrl;
    thumbnail.alt = `Preview of ${photo.file.name}`;
    thumbnail.loading = 'lazy';
    thumbnail.decoding = 'async';

    fileName.className = 'photo-name';
    fileName.textContent = photo.file.name;
    fileName.title = photo.file.name;

    openButton.append(thumbnail, fileName);
    card.append(openButton);

    if (photo.classification) {
      const badge = document.createElement('p');
      const reasons = document.createElement('p');
      const className = photo.classification.category.toLowerCase().replace('_', '-');

      badge.className = `classification-badge classification-${className}`;
      badge.textContent = photo.classification.isManual
        ? `${photo.classification.category.replace('_', ' ')} (manual)`
        : photo.classification.category.replace('_', ' ');
      reasons.className = 'classification-reasons';
      reasons.textContent = photo.classification.isManual
        ? 'Manual override'
        : photo.classification.issues.length > 0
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
  photoGrid.hidden = visiblePhotos.length === 0;
  emptyMessage.hidden = photos.length === 0 || visiblePhotos.length > 0;
}

export function showPhotoDetails(photo) {
  const dialog = document.querySelector('#photo-detail-dialog');
  const preview = document.querySelector('#detail-preview');
  const heading = document.querySelector('#detail-heading');
  const fileName = document.querySelector('#detail-filename');
  const classificationBadge = document.querySelector('#detail-classification');
  const manualNote = document.querySelector('#detail-manual-note');
  const metricsList = document.querySelector('#detail-metrics');
  const problemsList = document.querySelector('#detail-problems');
  const useAutomaticButton = document.querySelector('#use-automatic-classification');

  preview.src = photo.previewUrl;
  preview.alt = `Preview of ${photo.file.name}`;
  heading.textContent = 'Image details';
  fileName.textContent = photo.file.name;
  classificationBadge.className = 'classification-badge';

  if (photo.classification) {
    const className = photo.classification.category.toLowerCase().replace('_', '-');
    classificationBadge.classList.add(`classification-${className}`);
    classificationBadge.textContent = photo.classification.isManual
      ? `${photo.classification.category.replace('_', ' ')} (manual)`
      : photo.classification.category.replace('_', ' ');
  } else {
    classificationBadge.textContent = 'Not analyzed yet';
  }

  manualNote.hidden = !photo.manualClassification;

  if (photo.manualClassification) {
    const automaticIssues = photo.automaticClassification?.issues ?? [];
    manualNote.textContent = automaticIssues.length > 0
      ? `Manual override is active. Automatic flags: ${automaticIssues.join(', ')}.`
      : 'Manual override is active. The automatic analysis did not flag any thresholds.';
  }

  metricsList.replaceChildren();

  if (photo.metrics) {
    addDetailMetric(metricsList, 'Image size', `${photo.metrics.width} x ${photo.metrics.height}`);
    addDetailMetric(metricsList, 'Average brightness', photo.metrics.averageBrightness.toFixed(1));
    addDetailMetric(metricsList, 'Very dark pixels', formatPercent(photo.metrics.veryDarkPercent));
    addDetailMetric(metricsList, 'Very bright pixels', formatPercent(photo.metrics.veryBrightPercent));
    addDetailMetric(metricsList, 'Shadow clipping', formatPercent(photo.metrics.shadowClippingPercent));
    addDetailMetric(metricsList, 'Highlight clipping', formatPercent(photo.metrics.highlightClippingPercent));
    addDetailMetric(metricsList, 'Sharpness score', photo.metrics.sharpnessScore.toFixed(1));
  } else {
    addDetailMetric(metricsList, 'Measurements', 'Analyze this image first.');
  }

  problemsList.replaceChildren();
  const automaticIssues = photo.automaticClassification?.issues ?? [];

  if (!photo.metrics) {
    addProblem(problemsList, 'Analyze this image to see automatic flags.');
  } else if (automaticIssues.length === 0) {
    addProblem(problemsList, 'No problems flagged by the current thresholds.');
  } else {
    for (const issue of automaticIssues) {
      addProblem(problemsList, issue);
    }
  }

  for (const button of dialog.querySelectorAll('[data-manual-classification]')) {
    button.disabled = !photo.metrics;
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.manualClassification === photo.classification?.category),
    );
  }

  useAutomaticButton.hidden = !photo.manualClassification;

  if (!dialog.open) {
    dialog.showModal();
  }
}

export function showCheckReviewPhoto(photo, index, totalCount) {
  const dialog = document.querySelector('#check-review-dialog');
  const reviewContent = document.querySelector('#review-content');
  const reviewComplete = document.querySelector('#review-complete');

  document.querySelector('#review-heading').textContent = `CHECK - ${index + 1} / ${totalCount}`;
  document.querySelector('#review-preview').src = photo.previewUrl;
  document.querySelector('#review-preview').alt = `Preview of ${photo.file.name}`;
  document.querySelector('#review-filename').textContent = photo.file.name;
  document.querySelector('#review-previous').disabled = index === 0;
  document.querySelector('#review-next').textContent = index === totalCount - 1 ? 'Finish' : 'Next';

  const metricsList = document.querySelector('#review-metrics');
  metricsList.replaceChildren();
  addDetailMetric(metricsList, 'Image size', `${photo.metrics.width} x ${photo.metrics.height}`);
  addDetailMetric(metricsList, 'Average brightness', photo.metrics.averageBrightness.toFixed(1));
  addDetailMetric(metricsList, 'Very dark pixels', formatPercent(photo.metrics.veryDarkPercent));
  addDetailMetric(metricsList, 'Very bright pixels', formatPercent(photo.metrics.veryBrightPercent));
  addDetailMetric(metricsList, 'Shadow clipping', formatPercent(photo.metrics.shadowClippingPercent));
  addDetailMetric(metricsList, 'Highlight clipping', formatPercent(photo.metrics.highlightClippingPercent));
  addDetailMetric(metricsList, 'Sharpness score', photo.metrics.sharpnessScore.toFixed(1));

  const flagsList = document.querySelector('#review-flags');
  flagsList.replaceChildren();
  const automaticIssues = photo.automaticClassification?.issues ?? [];

  if (automaticIssues.length === 0) {
    addProblem(flagsList, 'No problems flagged by the current thresholds.');
  } else {
    for (const issue of automaticIssues) {
      addProblem(flagsList, issue);
    }
  }

  const manualNote = document.querySelector('#review-manual-note');
  manualNote.hidden = !photo.manualClassification;

  if (photo.manualClassification) {
    manualNote.textContent = `Current category is a manual override: ${photo.manualClassification.replace('_', ' ')}.`;
  }

  for (const button of dialog.querySelectorAll('[data-review-classification]')) {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.reviewClassification === photo.classification.category),
    );
  }

  reviewContent.hidden = false;
  reviewComplete.hidden = true;

  if (!dialog.open) {
    dialog.showModal();
  }
}

export function showCheckReviewComplete() {
  const dialog = document.querySelector('#check-review-dialog');

  document.querySelector('#review-heading').textContent = 'Review complete';
  document.querySelector('#review-content').hidden = true;
  document.querySelector('#review-complete').hidden = false;

  if (!dialog.open) {
    dialog.showModal();
  }
}

function addDetailMetric(container, label, value) {
  const metricLabel = document.createElement('dt');
  const metricValue = document.createElement('dd');

  metricLabel.textContent = label;
  metricValue.textContent = value;
  container.append(metricLabel, metricValue);
}

function addProblem(container, message) {
  const problem = document.createElement('li');
  problem.textContent = message;
  container.append(problem);
}

export function updateResultSummary(photos, activeFilter = 'ALL') {
  const resultSummary = document.querySelector('#result-summary');
  const reviewActions = document.querySelector('#review-actions');
  const reviewButton = document.querySelector('#review-check-button');
  const exportControls = document.querySelector('#export-controls');
  const counts = {
    ALL: photos.length,
    GOOD: 0,
    CHECK: 0,
    NEEDS_EDITING: 0,
  };

  for (const photo of photos) {
    const category = photo.classification?.category;

    if (category === 'GOOD' || category === 'CHECK' || category === 'NEEDS_EDITING') {
      counts[category] += 1;
    }
  }

  document.querySelector('#count-all').textContent = counts.ALL;
  document.querySelector('#count-good').textContent = counts.GOOD;
  document.querySelector('#count-check').textContent = counts.CHECK;
  document.querySelector('#count-needs-editing').textContent = counts.NEEDS_EDITING;

  for (const button of resultSummary.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', button.dataset.filter === activeFilter);
  }

  resultSummary.hidden = photos.length === 0;
  reviewActions.hidden = counts.CHECK === 0;
  reviewButton.textContent = `Review CHECK images (${counts.CHECK})`;
  exportControls.hidden = counts.GOOD + counts.CHECK + counts.NEEDS_EDITING === 0;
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
