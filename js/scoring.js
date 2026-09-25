import { DEFAULT_SETTINGS } from './settings.js';

export function classifyImage(metrics, settings = DEFAULT_SETTINGS) {
  const issues = [];

  if (metrics.averageBrightness < settings.exposure.tooDark) {
    issues.push('Too dark');
  }

  if (metrics.averageBrightness > settings.exposure.tooBright) {
    issues.push('Too bright');
  }

  if (metrics.shadowClippingPercent > settings.clipping.shadowPercent) {
    issues.push('Shadow clipping');
  }

  if (metrics.highlightClippingPercent > settings.clipping.highlightPercent) {
    issues.push('Highlight clipping');
  }

  if (metrics.sharpnessScore < settings.sharpness.badBelow) {
    issues.push('Low sharpness');
  }

  let category = 'GOOD';

  if (issues.length >= settings.classification.needsEditingIssueCount) {
    category = 'NEEDS_EDITING';
  } else if (issues.length > 0) {
    category = 'CHECK';
  }

  return { category, issues };
}
