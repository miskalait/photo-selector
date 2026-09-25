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
    const grayscaleValues = new Float32Array(pixelCount);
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
      const pixelIndex = index / 4;

      brightnessTotal += brightness;
      grayscaleValues[pixelIndex] = brightness;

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

    const sharpnessScore = calculateLaplacianVariance(grayscaleValues, width, height);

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
      sharpnessScore,
    };
  } finally {
    image.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}

function calculateLaplacianVariance(grayscaleValues, width, height) {
  if (width < 3 || height < 3) {
    return 0;
  }

  // The Laplacian responds to local brightness changes; its variance is the raw sharpness score.
  let laplacianTotal = 0;
  let squaredLaplacianTotal = 0;
  let edgePixelCount = 0;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const pixelIndex = y * width + x;
      const center = grayscaleValues[pixelIndex];
      const top = grayscaleValues[pixelIndex - width];
      const bottom = grayscaleValues[pixelIndex + width];
      const left = grayscaleValues[pixelIndex - 1];
      const right = grayscaleValues[pixelIndex + 1];
      const laplacian = top + bottom + left + right - 4 * center;

      laplacianTotal += laplacian;
      squaredLaplacianTotal += laplacian * laplacian;
      edgePixelCount += 1;
    }
  }

  const averageLaplacian = laplacianTotal / edgePixelCount;
  const averageSquaredLaplacian = squaredLaplacianTotal / edgePixelCount;

  return Math.max(0, averageSquaredLaplacian - averageLaplacian * averageLaplacian);
}
