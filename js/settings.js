// Pixel cutoffs describe what the analyzer measures. Classification rules
// will use the other settings in a later step.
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
};
