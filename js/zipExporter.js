const categoryFolders = [
  { category: 'GOOD', folder: 'Good' },
  { category: 'CHECK', folder: 'Check' },
  { category: 'NEEDS_EDITING', folder: 'Needs-Editing' },
];

const maximumUint16 = 0xffff;
const maximumUint32 = 0xffffffff;
const utf8Encoder = new TextEncoder();
const crcTable = createCrcTable();

export async function createCategorizedZip(images, scope, onProgress = () => {}) {
  const foldersToInclude = scope === 'ALL'
    ? categoryFolders
    : categoryFolders.filter((item) => item.category === scope);

  if (foldersToInclude.length === 0) {
    throw new Error('Choose All categories or one category to export.');
  }

  const imagesToExport = images.filter((image) =>
    foldersToInclude.some((item) => item.category === image.category),
  );

  if (imagesToExport.length === 0) {
    throw new Error('There are no categorized images in this selection to export.');
  }

  const totalEntryCount = 1 + foldersToInclude.length + imagesToExport.length;

  if (totalEntryCount > maximumUint16) {
    throw new Error('This export has too many files for the simple ZIP format.');
  }

  const localParts = [];
  const centralRecords = [];
  let localOffset = 0;

  const topFolder = createEntry('PhotoAnalysis/', 0, 0, localOffset, true);
  localParts.push(topFolder.localHeader);
  centralRecords.push(topFolder.centralRecord);
  localOffset += topFolder.localHeader.length;

  for (const categoryFolder of foldersToInclude) {
    const folderName = `PhotoAnalysis/${categoryFolder.folder}/`;
    const folderEntry = createEntry(folderName, 0, 0, localOffset, true);

    localParts.push(folderEntry.localHeader);
    centralRecords.push(folderEntry.centralRecord);
    localOffset += folderEntry.localHeader.length;
  }

  let completedCount = 0;

  for (const categoryFolder of foldersToInclude) {
    const usedNames = new Set();
    const imagesInFolder = imagesToExport.filter(
      (image) => image.category === categoryFolder.category,
    );

    for (const image of imagesInFolder) {
      if (image.file.size > maximumUint32) {
        throw new Error('An image is larger than the simple ZIP format supports.');
      }

      const fileName = getUniqueFileName(image.file.name, usedNames);
      const archivePath = `PhotoAnalysis/${categoryFolder.folder}/${fileName}`;
      const crc32 = await calculateCrc32(image.file);
      const fileEntry = createEntry(archivePath, image.file.size, crc32, localOffset, false);
      const nextOffset = localOffset + fileEntry.localHeader.length + image.file.size;

      if (nextOffset > maximumUint32) {
        throw new Error('This ZIP would exceed 4 GB. Export one category at a time.');
      }

      localParts.push(fileEntry.localHeader, image.file);
      centralRecords.push(fileEntry.centralRecord);
      localOffset = nextOffset;
      completedCount += 1;
      onProgress(completedCount, imagesToExport.length, image.file.name);
    }
  }

  const centralDirectoryOffset = localOffset;
  const centralDirectorySize = centralRecords.reduce(
    (total, record) => total + record.length,
    0,
  );

  if (centralDirectoryOffset + centralDirectorySize > maximumUint32) {
    throw new Error('This ZIP would exceed 4 GB. Export one category at a time.');
  }

  const endRecord = createEndRecord(
    centralRecords.length,
    centralDirectorySize,
    centralDirectoryOffset,
  );

  return new Blob([...localParts, ...centralRecords, endRecord], {
    type: 'application/zip',
  });
}

function createEntry(path, size, crc32, localOffset, isDirectory) {
  const fileNameBytes = utf8Encoder.encode(path);

  if (fileNameBytes.length > maximumUint16) {
    throw new Error('An image filename is too long to place in a ZIP file.');
  }

  const localHeader = new Uint8Array(30 + fileNameBytes.length);
  const localView = new DataView(localHeader.buffer);

  localView.setUint32(0, 0x04034b50, true);
  localView.setUint16(4, 20, true);
  localView.setUint16(6, 0x0800, true);
  localView.setUint16(8, 0, true);
  localView.setUint16(10, 0, true);
  localView.setUint16(12, 0x0021, true);
  localView.setUint32(14, crc32, true);
  localView.setUint32(18, size, true);
  localView.setUint32(22, size, true);
  localView.setUint16(26, fileNameBytes.length, true);
  localView.setUint16(28, 0, true);
  localHeader.set(fileNameBytes, 30);

  const centralRecord = new Uint8Array(46 + fileNameBytes.length);
  const centralView = new DataView(centralRecord.buffer);

  centralView.setUint32(0, 0x02014b50, true);
  centralView.setUint16(4, 20, true);
  centralView.setUint16(6, 20, true);
  centralView.setUint16(8, 0x0800, true);
  centralView.setUint16(10, 0, true);
  centralView.setUint16(12, 0, true);
  centralView.setUint16(14, 0x0021, true);
  centralView.setUint32(16, crc32, true);
  centralView.setUint32(20, size, true);
  centralView.setUint32(24, size, true);
  centralView.setUint16(28, fileNameBytes.length, true);
  centralView.setUint16(30, 0, true);
  centralView.setUint16(32, 0, true);
  centralView.setUint16(34, 0, true);
  centralView.setUint16(36, 0, true);
  centralView.setUint32(38, isDirectory ? 0x10 : 0, true);
  centralView.setUint32(42, localOffset, true);
  centralRecord.set(fileNameBytes, 46);

  return { localHeader, centralRecord };
}

function createEndRecord(entryCount, centralDirectorySize, centralDirectoryOffset) {
  const endRecord = new Uint8Array(22);
  const view = new DataView(endRecord.buffer);

  view.setUint32(0, 0x06054b50, true);
  view.setUint16(4, 0, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, entryCount, true);
  view.setUint16(10, entryCount, true);
  view.setUint32(12, centralDirectorySize, true);
  view.setUint32(16, centralDirectoryOffset, true);
  view.setUint16(20, 0, true);

  return endRecord;
}

async function calculateCrc32(file) {
  const chunkSize = 1024 * 1024;
  let crc = 0xffffffff;

  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const chunk = new Uint8Array(
      await file.slice(offset, offset + chunkSize).arrayBuffer(),
    );

    for (const byte of chunk) {
      crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 0xff];
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function createCrcTable() {
  const table = new Uint32Array(256);

  for (let index = 0; index < table.length; index += 1) {
    let value = index;

    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1
        ? 0xedb88320 ^ (value >>> 1)
        : value >>> 1;
    }

    table[index] = value >>> 0;
  }

  return table;
}

function getUniqueFileName(originalName, usedNames) {
  let fileName = originalName.replace(/[\\/\0]/g, '_').trim();

  if (!fileName || fileName === '.' || fileName === '..') {
    fileName = 'image';
  }

  const extensionIndex = fileName.lastIndexOf('.');
  const hasExtension = extensionIndex > 0;
  const name = hasExtension ? fileName.slice(0, extensionIndex) : fileName;
  const extension = hasExtension ? fileName.slice(extensionIndex) : '';
  let uniqueName = fileName;
  let copyNumber = 2;

  while (usedNames.has(uniqueName.toLowerCase())) {
    uniqueName = `${name} (${copyNumber})${extension}`;
    copyNumber += 1;
  }

  usedNames.add(uniqueName.toLowerCase());
  return uniqueName;
}

export function downloadZip(blob, fileName = 'PhotoAnalysis.zip') {
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = downloadUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
}
