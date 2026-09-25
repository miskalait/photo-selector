// Keep analysis cutoffs and classification rules in one editable settings object.
export const DEFAULT_SETTINGS = {
  analysis: {
    maxDimension: 800,
    veryDarkPixelBelow: 40,
    veryBrightPixelAbove: 220,
    clippedShadowChannelBelow: 5,
    clippedHighlightChannelAbove: 250,
  },
  exposure: {
    tooDark: 60,
    tooBright: 220,
  },
  clipping: {
    shadowPercent: 5,
    highlightPercent: 5,
  },
  sharpness: {
    badBelow: 200,
  },
  classification: {
    needsEditingIssueCount: 2,
  },
};

const STORAGE_KEY = 'image-analyzer-settings';

export function createDefaultSettings() {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
}

export function loadSettings() {
  const settings = createDefaultSettings();
  let savedValues;

  try {
    const savedText = localStorage.getItem(STORAGE_KEY);

    if (!savedText) {
      return settings;
    }

    savedValues = JSON.parse(savedText);
  } catch (error) {
    return settings;
  }

  if (!savedValues || typeof savedValues !== 'object') {
    return settings;
  }

  settings.exposure.tooDark = getSavedNumber(
    savedValues.exposure?.tooDark,
    settings.exposure.tooDark,
    0,
    255,
  );
  settings.exposure.tooBright = getSavedNumber(
    savedValues.exposure?.tooBright,
    settings.exposure.tooBright,
    0,
    255,
  );
  settings.clipping.shadowPercent = getSavedNumber(
    savedValues.clipping?.shadowPercent,
    settings.clipping.shadowPercent,
    0,
    100,
  );
  settings.clipping.highlightPercent = getSavedNumber(
    savedValues.clipping?.highlightPercent,
    settings.clipping.highlightPercent,
    0,
    100,
  );
  settings.sharpness.badBelow = getSavedNumber(
    savedValues.sharpness?.badBelow,
    settings.sharpness.badBelow,
    0,
    1040400,
  );
  settings.classification.needsEditingIssueCount = Math.round(getSavedNumber(
    savedValues.classification?.needsEditingIssueCount,
    settings.classification.needsEditingIssueCount,
    2,
    4,
  ));

  if (settings.exposure.tooDark >= settings.exposure.tooBright) {
    settings.exposure.tooDark = DEFAULT_SETTINGS.exposure.tooDark;
    settings.exposure.tooBright = DEFAULT_SETTINGS.exposure.tooBright;
  }

  return settings;
}

function getSavedNumber(value, defaultValue, minimum, maximum) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return defaultValue;
  }

  return Math.min(maximum, Math.max(minimum, value));
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    return false;
  }
}

export function resetSavedSettings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    return false;
  }
}
