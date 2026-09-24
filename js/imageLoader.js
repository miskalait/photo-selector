const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const supportedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function getFileExtension(fileName) {
  const lastDotIndex = fileName.lastIndexOf('.');

  if (lastDotIndex === -1) {
    return '';
  }

  return fileName.slice(lastDotIndex).toLowerCase();
}

function isSupportedImage(file) {
  const fileType = file.type.toLowerCase();
  const fileExtension = getFileExtension(file.name);

  return supportedTypes.has(fileType) || supportedExtensions.has(fileExtension);
}

export function getSupportedImageFiles(fileList) {
  const supportedFiles = [];
  let unsupportedCount = 0;

  for (const file of fileList) {
    if (isSupportedImage(file)) {
      supportedFiles.push(file);
    } else {
      unsupportedCount += 1;
    }
  }

  return { supportedFiles, unsupportedCount };
}
