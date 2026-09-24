import { DEFAULT_SETTINGS } from './settings.js';

export async function analyzeImage(file, settings = DEFAULT_SETTINGS) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) {
    image.close();
    throw new Error('Could not create a canvas context for this image.');
  }

  const scale = Math.min(
    1,
    settings.analysis.maxDimension / Math.max(image.width, image.height),
  );
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  canvas.width = width;
  canvas.height = height;

  try {
    context.drawImage(image, 0, 0, width, height);

    const imageData = context.getImageData(0, 0, width, height).data;
    const pixelCount = width * height;
    let brightnessTotal = 0;
    let veryDarkPixelCount = 0;
    let veryBrightPixelCount = 0;
    let clippedShadowPixelCount = 0;
    let clippedHighlightPixelCount = 0;

    for (let index = 0; index < imageData.length; index += 4) {
      const red = imageData[index];
      const green = imageData[index + 1];
      const blue = imageData[index + 2];
      const brightness = 0.2126 * red + 0.7152 * green + 0.0722 * blue;

      brightnessTotal += brightness;

      if (brightness < settings.analysis.veryDarkPixelBelow) {
        veryDarkPixelCount += 1;
      }

      if (brightness > settings.analysis.veryBrightPixelAbove) {
        veryBrightPixelCount += 1;
      }

      if (
        red <= settings.analysis.clippedShadowChannelBelow &&
        green <= settings.analysis.clippedShadowChannelBelow &&
        blue <= settings.analysis.clippedShadowChannelBelow
      ) {
        clippedShadowPixelCount += 1;
      }

      if (
        red >= settings.analysis.clippedHighlightChannelAbove &&
        green >= settings.analysis.clippedHighlightChannelAbove &&
        blue >= settings.analysis.clippedHighlightChannelAbove
      ) {
        clippedHighlightPixelCount += 1;
      }
    }

    return {
      width: image.width,
      height: image.height,
      analyzedWidth: width,
      analyzedHeight: height,
      averageBrightness: brightnessTotal / pixelCount,
      veryDarkPercent: (veryDarkPixelCount / pixelCount) * 100,
      veryBrightPercent: (veryBrightPixelCount / pixelCount) * 100,
      shadowClippingPercent: (clippedShadowPixelCount / pixelCount) * 100,
      highlightClippingPercent: (clippedHighlightPixelCount / pixelCount) * 100,
    };
  } finally {
    image.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
