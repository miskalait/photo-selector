import {
  getFolderIdFromLink,
  listJpegFilesInFolder,
} from './googleDrive.js';
import { SHARED_LOGIN_EMAIL, SHARED_LOGIN_USERNAME } from './config.js';
import {
  firebaseAuthConfigured,
  signInToFirebase,
  signOutFromFirebase,
  watchFirebaseUser,
} from './firebaseAuth.js';

const authGate = document.querySelector('#auth-gate');
const authForm = document.querySelector('#auth-form');
const loginUsername = document.querySelector('#login-username');
const loginPassword = document.querySelector('#login-password');
const passwordVisibilityToggle = document.querySelector('#password-visibility-toggle');
const loginButton = document.querySelector('#login-button');
const authStatus = document.querySelector('#auth-status');
const signOutButton = document.querySelector('#sign-out-button');
const languageControl = document.querySelector('.language-control');
const pageHeader = document.querySelector('.page-header');

const folderForm = document.querySelector('#folder-form');
const folderLinkInput = document.querySelector('#folder-link');
const connectButton = document.querySelector('#connect-button');
const reconnectButton = document.querySelector('#reconnect-button');
const localPhotoInput = document.querySelector('#local-photo-input');
const localPhotoButton = document.querySelector('#local-photo-button');
const connectionStatus = document.querySelector('#connection-status');
const connectPanel = document.querySelector('#connect-panel');
const changeSourceButton = document.querySelector('#change-source-button');
const gallerySection = document.querySelector('#gallery-section');
const folderNameLabel = document.querySelector('#folder-name');
const photoCountLabel = document.querySelector('#photo-count');
const photoGrid = document.querySelector('#photo-grid');
const selectionCount = document.querySelector('#selection-count');
const selectionEmpty = document.querySelector('#selection-empty');
const selectedPhotoList = document.querySelector('#selected-photo-list');
const clearSelectionButton = document.querySelector('#clear-selection-button');
const selectionSaveNote = document.querySelector('#selection-save-note');
const copyListButton = document.querySelector('#copy-list-button');
const whatsappButton = document.querySelector('#whatsapp-button');
const shareStatus = document.querySelector('#share-status');
const photoDialog = document.querySelector('#photo-dialog');
const dialogFilename = document.querySelector('#dialog-filename');
const dialogPosition = document.querySelector('#dialog-position');
const dialogImage = document.querySelector('#dialog-image');
const dialogDriveFrame = document.querySelector('#dialog-drive-frame');
const closeDialogButton = document.querySelector('#close-dialog-button');
const dialogPreviousButton = document.querySelector('#dialog-previous-button');
const dialogNextButton = document.querySelector('#dialog-next-button');
const dialogYesButton = document.querySelector('#dialog-yes-button');
const dialogNoButton = document.querySelector('#dialog-no-button');
const languageToggle = document.querySelector('#language-toggle');
const languageMenu = document.querySelector('#language-menu');
const languageOptions = document.querySelectorAll('[data-language]');
const currentLanguageFlag = document.querySelector('#current-language-flag');
const currentLanguageLabel = document.querySelector('#current-language-label');
const sourceSummary = document.querySelector('#source-summary');
const changeSourceLabel = document.querySelector('#change-source-label');
const selectionDetails = document.querySelector('#selection-details');
const selectionPanel = document.querySelector('#selection-panel');
const selectionToggle = document.querySelector('#selection-toggle');

const thumbUpIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
const thumbDownIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>';

const translations = {
  en: {
    loginTitle: 'Sign in to continue', usernameLabel: 'Username or email', passwordLabel: 'Password', loginButton: 'Sign in',
    showPassword: 'Show password', hidePassword: 'Hide password',
    loginLoading: 'Signing in...', signOut: 'Sign out', loginIncorrect: 'Incorrect username or password.',
    loginRateLimited: 'Too many attempts. Wait a little and try again.', loginNetworkError: 'Could not contact Firebase. Check your internet connection and try again.',
    loginSetupMissing: 'Complete Firebase setup in js/config.js, then create the shared user in Firebase Authentication.',
    loginUsernameSetup: 'Set SHARED_LOGIN_EMAIL in js/config.js to the email of the shared Firebase user.',
    loginOnlySharedUser: 'This site only accepts its configured shared account.', loginUnexpected: 'Sign-in failed. Please try again.',
    pageTitle: 'AUREV CREATIVE', pageHeading: 'Choose your photos', privacyLink: 'Privacy notice',
    languageLabel: 'Language', english: 'English', indonesian: 'Bahasa Indonesia', intro: 'Review the photo previews and mark the photos you would like edited.',
    loadPhotos: 'LOAD PHOTOS', collapseSource: 'Hide options', expandSource: 'Change folder',
    connectHeading: 'Load photos from Google Drive', driveInstructions: 'Paste a Google Drive folder link. The folder must be shared as Anyone with the link - Viewer so the gallery can list and show its photo previews.',
    folderLinkLabel: 'Google Drive folder link', loadFolder: 'Load folder', loading: 'Loading...',
    privacyNotice: 'Only use a folder intended to be public to anyone with its link. The app does not upload or store photos or selections.',
    orLocal: 'OR SELECT FROM THIS DEVICE', localInstructions: 'Choose local photo previews to try the selector. They stay in your browser and are not uploaded.', chooseLocal: 'Choose local photos',
    yourGallery: 'YOUR GALLERY', refreshPhotos: 'Refresh photos', loadingPhotos: 'Loading photos…', filterPhotos: 'Filter photos',
    all: 'All', yes: 'Yes', no: 'No', drivePhotos: 'Photos in the shared Drive folder', yourPicks: 'YOUR PICKS', selectedForEditing: 'Selected for editing',
    selectionSaveNote: 'Picks save automatically in this browser for each gallery. For local photos, select the same files again to restore them.', selectionSaveError: 'Could not save picks in this browser. Check browser storage settings.', clearSelection: 'Clear picks',
    emptySelection: 'Tap Pick on a photo to add it here. You can change your choices before sharing.', copyList: 'Copy filename list', sendWhatsApp: 'Send list to WhatsApp',
    shareNotice: 'Your picks are saved in this browser. Sharing sends only the filenames you selected.', closePreview: 'Close preview', previousPhoto: 'Previous photo', nextPhoto: 'Next photo',
    drivePreview: 'Full photo preview in Google Drive', photoSelection: 'Photo selection', markNo: 'Mark as not selected', markYes: 'Select this photo', thumbsDown: 'Thumbs down', thumbsUp: 'Thumbs up',
    photo: '{n} photo', photos: '{n} photos', countSummary: '{photoWord} - {selected} selected', selectedPhotos: 'Selected photos for editing ({n})', gallery: 'Gallery',
    noSelected: 'No photos selected yet.', noFiltered: 'No photos to show in this filter.', previewBrowse: 'Preview loads as you browse', previewError: 'Could not load this preview. Check that the JPEG is public.',
    previewOf: 'Preview of {name}', openPreview: 'Open larger preview of {name}', yesFor: 'Yes, {name}', noFor: 'No, {name}', remove: 'Remove', position: '{current} of {total}',
    copied: 'Filename list copied. You can paste it into a message.', copyBlocked: 'Copy was blocked by the browser. Select the filenames below and copy them manually.',
    whatsappOpened: 'WhatsApp opened with your selected filenames. Review the message and tap Send.', clipboardUnavailable: 'Clipboard access is unavailable.',
    invalidLink: 'Paste a valid Google Drive folder link.', wrongLink: 'The link must be a Google Drive folder link.', folderIdMissing: 'I could not find a folder ID in that link. Copy the folder link from Google Drive.',
    apiKeyMissing: 'Add your Google Drive API key in js/config.js first.', notFolder: 'That Drive link does not point to a folder.', driveNoAccess: 'Google cannot access this folder. Set General access to Anyone with the link - Viewer and try again.',
    driveRequestFailed: 'Google Drive request failed ({status}).', checkFolder: 'Checking the public Drive folder...', loadingPreviews: 'Loading photo previews from Google Drive...',
    emptyDrive: 'Folder connected, but it does not contain any photo previews.', connected: 'Connected. Found {n} photo previews.',
    connectionFailed: 'Could not connect to the Drive folder.', noLocalPhotos: 'Choose one or more photo files to start.', localReady: '{n} local JPEG previews are ready. Nothing was uploaded.',
    localReadyOne: '1 local JPEG preview is ready. Nothing was uploaded.', noLocalDisplay: 'Could not display this local photo.',
    noPreviewLink: 'This photo has no preview link.', galleryChanged: 'The gallery changed before this preview loaded.',
    sourcePublicWarning: 'Only use a folder intended to be public to anyone with its link. The app does not upload or store photos or selections.',
    headingLocal: 'Local test photos',
    pick: 'Pick', picked: 'Picked', noPick: 'No pick', showPicked: 'Show picked photos', toggleSelection: 'Show or hide picks',
  },
  id: {
    loginTitle: 'Masuk untuk melanjutkan', usernameLabel: 'Nama pengguna atau email', passwordLabel: 'Kata sandi', loginButton: 'Masuk',
    showPassword: 'Tampilkan kata sandi', hidePassword: 'Sembunyikan kata sandi',
    loginLoading: 'Sedang masuk...', signOut: 'Keluar', loginIncorrect: 'Nama pengguna atau kata sandi salah.',
    loginRateLimited: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.', loginNetworkError: 'Tidak dapat terhubung ke Firebase. Periksa koneksi internet lalu coba lagi.',
    loginSetupMissing: 'Lengkapi konfigurasi Firebase di js/config.js, lalu buat akun bersama di Firebase Authentication.',
    loginUsernameSetup: 'Atur SHARED_LOGIN_EMAIL di js/config.js ke email akun Firebase bersama.',
    loginOnlySharedUser: 'Situs ini hanya menerima akun bersama yang telah dikonfigurasi.', loginUnexpected: 'Gagal masuk. Silakan coba lagi.',
    pageTitle: 'AUREV CREATIVE', pageHeading: 'Pilih foto Anda', privacyLink: 'Pemberitahuan privasi',
    languageLabel: 'Bahasa', english: 'Inggris', indonesian: 'Bahasa Indonesia', intro: 'Tinjau pratinjau foto, lalu tandai foto yang ingin Anda minta untuk diedit.',
    loadPhotos: 'MUAT FOTO', collapseSource: 'Tutup opsi', expandSource: 'Ganti folder',
    connectHeading: 'Muat foto dari Google Drive', driveInstructions: 'Tempel tautan folder Google Drive. Folder harus dibagikan dengan akses Siapa saja yang memiliki link - Pelihat agar galeri dapat menampilkan pratinjau foto.',
    folderLinkLabel: 'Tautan folder Google Drive', loadFolder: 'Muat folder', loading: 'Memuat...',
    privacyNotice: 'Gunakan folder yang memang boleh diakses oleh siapa saja yang memiliki link. Aplikasi tidak mengunggah atau menyimpan foto maupun pilihan Anda.',
    orLocal: 'ATAU PILIH DARI PERANGKAT INI', localInstructions: 'Pilih foto dari perangkat untuk mencoba aplikasi. Foto tetap di browser dan tidak diunggah.', chooseLocal: 'Pilih foto dari perangkat',
    yourGallery: 'GALERI ANDA', refreshPhotos: 'Muat ulang foto', loadingPhotos: 'Memuat foto…', filterPhotos: 'Filter foto',
    all: 'Semua', yes: 'Ya', no: 'Tidak', drivePhotos: 'Foto dalam folder Drive bersama', yourPicks: 'PILIHAN ANDA', selectedForEditing: 'Dipilih untuk diedit',
    selectionSaveNote: 'Pilihan tersimpan otomatis di browser ini untuk setiap galeri. Untuk foto lokal, pilih kembali file yang sama untuk memulihkannya.', selectionSaveError: 'Pilihan tidak dapat disimpan di browser ini. Periksa pengaturan penyimpanan browser.', clearSelection: 'Hapus pilihan',
    emptySelection: 'Ketuk Pilih pada foto untuk menambahkannya ke sini. Anda masih bisa mengubah pilihan sebelum membagikannya.', copyList: 'Salin daftar nama file', sendWhatsApp: 'Kirim daftar ke WhatsApp',
    shareNotice: 'Pilihan Anda tersimpan di browser ini. Saat dibagikan, hanya nama file yang Anda pilih yang dikirim.', closePreview: 'Tutup pratinjau', previousPhoto: 'Foto sebelumnya', nextPhoto: 'Foto berikutnya',
    drivePreview: 'Pratinjau foto penuh di Google Drive', photoSelection: 'Pilihan foto', markNo: 'Tandai tidak dipilih', markYes: 'Pilih foto ini', thumbsDown: 'Jempol ke bawah', thumbsUp: 'Jempol ke atas',
    photo: '{n} foto', photos: '{n} foto', countSummary: '{total} foto - {selected} dipilih', selectedPhotos: 'Foto yang dipilih untuk diedit ({n})', gallery: 'Galeri',
    noSelected: 'Belum ada foto yang dipilih.', noFiltered: 'Tidak ada foto dalam filter ini.', previewBrowse: 'Pratinjau dimuat saat Anda menelusuri foto', previewError: 'Pratinjau tidak dapat dimuat. Pastikan file JPEG dapat diakses publik.',
    previewOf: 'Pratinjau {name}', openPreview: 'Buka pratinjau lebih besar untuk {name}', yesFor: 'Ya, {name}', noFor: 'Tidak, {name}', remove: 'Hapus', position: '{current} dari {total}',
    copied: 'Daftar nama file disalin. Anda dapat menempelkannya ke pesan.', copyBlocked: 'Browser memblokir penyalinan. Pilih nama file di bawah, lalu salin secara manual.',
    whatsappOpened: 'WhatsApp dibuka dengan daftar nama file pilihan Anda. Periksa pesan lalu tekan Kirim.', clipboardUnavailable: 'Akses papan klip tidak tersedia.',
    invalidLink: 'Tempel tautan folder Google Drive yang valid.', wrongLink: 'Tautan tersebut bukan tautan folder Google Drive.', folderIdMissing: 'ID folder tidak ditemukan di tautan tersebut. Salin tautan folder dari Google Drive.',
    apiKeyMissing: 'Tambahkan kunci API Google Drive di js/config.js terlebih dahulu.', notFolder: 'Tautan Drive tersebut tidak mengarah ke folder.', driveNoAccess: 'Google tidak dapat mengakses folder ini. Atur Akses umum ke Siapa saja yang memiliki link - Pelihat, lalu coba lagi.',
    driveRequestFailed: 'Permintaan Google Drive gagal ({status}).', checkFolder: 'Memeriksa folder Drive publik...', loadingPreviews: 'Memuat pratinjau foto dari Google Drive...',
    emptyDrive: 'Folder terhubung, tetapi tidak berisi pratinjau foto.', connected: 'Terhubung. Ditemukan {n} pratinjau foto.',
    connectionFailed: 'Tidak dapat terhubung ke folder Drive.', noLocalPhotos: 'Pilih satu atau beberapa file foto untuk memulai.', localReady: '{n} pratinjau JPEG lokal siap. Tidak ada file yang diunggah.',
    localReadyOne: '1 pratinjau JPEG lokal siap. Tidak ada file yang diunggah.', noLocalDisplay: 'Foto lokal ini tidak dapat ditampilkan.',
    noPreviewLink: 'Foto ini tidak memiliki tautan pratinjau.', galleryChanged: 'Galeri berubah sebelum pratinjau ini dimuat.', sourcePublicWarning: 'Gunakan folder yang memang boleh diakses oleh siapa saja yang memiliki link. Aplikasi tidak mengunggah atau menyimpan foto maupun pilihan Anda.',
    headingLocal: 'Foto uji lokal',
    pick: 'Pilih', picked: 'Dipilih', noPick: 'Tidak dipilih', showPicked: 'Tampilkan foto pilihan', toggleSelection: 'Tampilkan atau sembunyikan pilihan',
  },
};

let currentLanguage = localStorage.getItem('photo-selector-language') === 'id' ? 'id' : 'en';
const t = (key, values = {}) => (translations[currentLanguage][key] ?? translations.en[key] ?? key)
  .replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');

function setLanguage(language) {
  currentLanguage = language === 'id' ? 'id' : 'en';
  localStorage.setItem('photo-selector-language', currentLanguage);
  for (const button of languageOptions) {
    const isActive = button.dataset.language === currentLanguage;
    button.setAttribute('aria-pressed', String(isActive));
  }
  currentLanguageFlag.src = currentLanguage === 'id' ? 'svg/indonesia.svg' : 'svg/uk.svg';
  document.documentElement.lang = currentLanguage;
  document.title = t('pageTitle');
  document.querySelector('meta[name="description"]').content = currentLanguage === 'id'
    ? 'Pilih foto yang ingin Anda minta untuk diedit dari galeri Google Drive.'
    : 'Choose the photos you want edited from a Google Drive gallery.';
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-attr]').forEach((element) => {
    for (const entry of element.dataset.i18nAttr.split(',')) {
      const [attribute, key] = entry.split(':');
      element.setAttribute(attribute, t(key));
    }
  });
  const passwordIsVisible = loginPassword.type === 'text';
  const passwordToggleLabel = t(passwordIsVisible ? 'hidePassword' : 'showPassword');
  passwordVisibilityToggle.setAttribute('aria-label', passwordToggleLabel);
  passwordVisibilityToggle.title = passwordToggleLabel;
  passwordVisibilityToggle.setAttribute('aria-pressed', String(passwordIsVisible));
  currentLanguageLabel.textContent = t(currentLanguage === 'id' ? 'indonesian' : 'english');
  setConnectPanelExpanded(changeSourceButton.getAttribute('aria-expanded') === 'true');
  if (photos.length) {
    if (!currentFolderId) {
      currentFolderName = t('headingLocal');
      folderNameLabel.textContent = currentFolderName;
    }
    renderGallery();
    renderSelection();
  }
}

function showAuthStatus(messageKey, kind = 'error') {
  authStatus.textContent = t(messageKey);
  authStatus.dataset.kind = kind;
  authStatus.hidden = false;
}

function hideAuthStatus() {
  authStatus.hidden = true;
  delete authStatus.dataset.kind;
}

function setSignedIn(user) {
  const isSharedUser = Boolean(
    user
    && SHARED_LOGIN_EMAIL
    && user.email?.toLowerCase() === SHARED_LOGIN_EMAIL.trim().toLowerCase(),
  );
  if (isSharedUser) {
    authGate.hidden = true;
    document.body.classList.remove('auth-locked');
    pageHeader.prepend(languageControl);
    signOutButton.hidden = false;
    hideAuthStatus();
    return;
  }

  authGate.hidden = false;
  document.body.classList.add('auth-locked');
  authGate.prepend(languageControl);
  signOutButton.hidden = true;
  if (user) {
    showAuthStatus('loginOnlySharedUser');
    void signOutFromFirebase();
  }
}

function resolveLoginEmail(input) {
  const entered = input.trim();
  if (!SHARED_LOGIN_EMAIL.trim()) return '';
  if (entered.toLowerCase() === SHARED_LOGIN_USERNAME.trim().toLowerCase()) {
    return SHARED_LOGIN_EMAIL.trim();
  }
  if (entered.toLowerCase() === SHARED_LOGIN_EMAIL.trim().toLowerCase()) {
    return SHARED_LOGIN_EMAIL.trim();
  }
  return '';
}

function getLoginErrorKey(error) {
  if (['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/user-not-found', 'auth/wrong-password', 'auth/invalid-email'].includes(error.code)) {
    return 'loginIncorrect';
  }
  if (error.code === 'auth/too-many-requests') return 'loginRateLimited';
  if (error.code === 'auth/network-request-failed') return 'loginNetworkError';
  return 'loginUnexpected';
}

function setupFirebaseLogin() {
  if (!firebaseAuthConfigured) {
    showAuthStatus('loginSetupMissing');
  } else {
    watchFirebaseUser(setSignedIn, () => showAuthStatus('loginNetworkError'));
  }

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideAuthStatus();
    if (!firebaseAuthConfigured) {
      showAuthStatus('loginSetupMissing');
      return;
    }
    if (!SHARED_LOGIN_EMAIL.trim()) {
      showAuthStatus('loginUsernameSetup');
      return;
    }
    const email = resolveLoginEmail(loginUsername.value);
    if (!email) {
      showAuthStatus('loginIncorrect');
      loginPassword.value = '';
      return;
    }

    loginButton.disabled = true;
    loginButton.textContent = t('loginLoading');
    try {
      await signInToFirebase(email, loginPassword.value);
    } catch (error) {
      showAuthStatus(getLoginErrorKey(error));
      loginPassword.value = '';
      loginPassword.focus();
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = t('loginButton');
    }
  });

  signOutButton.addEventListener('click', async () => {
    signOutButton.disabled = true;
    try {
      await signOutFromFirebase();
    } catch {
      showAuthStatus('loginUnexpected');
    } finally {
      signOutButton.disabled = false;
    }
  });
}

function localizeMessage(message) {
  const exact = {
    'Paste a valid Google Drive folder link.': 'invalidLink',
    'The link must be a Google Drive folder link.': 'wrongLink',
    'I could not find a folder ID in that link. Copy the folder link from Google Drive.': 'folderIdMissing',
    'Add your Google Drive API key in js/config.js first.': 'apiKeyMissing',
    'That Drive link does not point to a folder.': 'notFolder',
    'Google cannot access this folder. Set General access to Anyone with the link - Viewer and try again.': 'driveNoAccess',
    'Could not display this local photo.': 'noLocalDisplay',
    'This photo has no preview link.': 'noPreviewLink',
    'The gallery changed before this preview loaded.': 'galleryChanged',
  };
  if (exact[message]) return t(exact[message]);
  const failedRequest = message.match(/^Google Drive request failed \((\d+)\)\.$/);
  if (failedRequest) return t('driveRequestFailed', { status: failedRequest[1] });
  return message;
}

function setLanguageMenuOpen(isOpen) {
  languageToggle.setAttribute('aria-expanded', String(isOpen));
  languageMenu.hidden = !isOpen;
}

languageToggle.addEventListener('click', () => {
  setLanguageMenuOpen(languageToggle.getAttribute('aria-expanded') !== 'true');
});

for (const option of languageOptions) {
  option.addEventListener('click', () => {
    setLanguage(option.dataset.language);
    setLanguageMenuOpen(false);
    languageToggle.focus();
  });
}

passwordVisibilityToggle.addEventListener('click', () => {
  const showPassword = loginPassword.type === 'password';
  loginPassword.type = showPassword ? 'text' : 'password';
  const label = t(showPassword ? 'hidePassword' : 'showPassword');
  passwordVisibilityToggle.setAttribute('aria-label', label);
  passwordVisibilityToggle.title = label;
  passwordVisibilityToggle.setAttribute('aria-pressed', String(showPassword));
  loginPassword.focus({ preventScroll: true });
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.language-control')) setLanguageMenuOpen(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && languageToggle.getAttribute('aria-expanded') === 'true') {
    setLanguageMenuOpen(false);
    languageToggle.focus();
  }
});

let currentFolderId = '';
let currentFolderResourceKey = '';
let currentFolderName = '';
let photos = [];
let selectedPhotoIds = new Set();
let activeFilter = 'ALL';
let activeDialogPhotoId = '';
let imageObserver = null;
const pendingPhotoLoads = new Map();

setLanguage(currentLanguage);
setupFirebaseLogin();

folderForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await connectFolder();
});

localPhotoButton.addEventListener('click', () => localPhotoInput.click());

changeSourceButton.addEventListener('click', () => {
  setConnectPanelExpanded(changeSourceButton.getAttribute('aria-expanded') !== 'true');
});

selectionToggle.addEventListener('click', () => {
  const isFolded = selectionPanel.classList.toggle('is-folded');
  selectionToggle.setAttribute('aria-expanded', String(!isFolded));
});

localPhotoInput.addEventListener('change', (event) => {
  loadLocalPhotos(event.target.files);
  localPhotoInput.value = '';
});

reconnectButton.addEventListener('click', async () => {
  if (!currentFolderId) {
    return;
  }

  await connectFolder({ reconnect: true });
});

document.querySelector('.filter-buttons').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');

  if (!button) {
    return;
  }

  activeFilter = button.dataset.filter;

  for (const filterButton of document.querySelectorAll('[data-filter]')) {
    const isActive = filterButton === button;
    filterButton.classList.toggle('is-active', isActive);
    filterButton.setAttribute('aria-pressed', String(isActive));
  }

  renderGallery();
});

photoGrid.addEventListener('click', (event) => {
  const choiceButton = event.target.closest('[data-choice]');

  if (choiceButton) {
    setPhotoChoice(choiceButton.dataset.photoId, choiceButton.dataset.choice === 'YES');
    return;
  }

  const previewButton = event.target.closest('[data-preview-photo]');

  if (previewButton) {
    openPhotoPreview(previewButton.dataset.previewPhoto);
  }
});

selectedPhotoList.addEventListener('click', (event) => {
  const removeButton = event.target.closest('[data-remove-photo]');

  if (removeButton) {
    setPhotoChoice(removeButton.dataset.removePhoto, false);
  }
});

copyListButton.addEventListener('click', async () => {
  try {
    await copyText(buildSelectionMessage());
    setShareStatus(t('copied'), 'success');
  } catch {
    setShareStatus(t('copyBlocked'), 'error');
  }
});

whatsappButton.addEventListener('click', () => {
  const whatsappUrl = new URL('https://wa.me/');
  whatsappUrl.searchParams.set('text', buildSelectionMessage());
  window.open(whatsappUrl.toString(), '_blank', 'noopener,noreferrer');
  setShareStatus(t('whatsappOpened'), 'success');
});

clearSelectionButton.addEventListener('click', () => {
  selectedPhotoIds.clear();
  saveSelection();
  renderGallery();
  renderSelection();

  if (photoDialog.open && activeDialogPhotoId) {
    dialogYesButton.setAttribute('aria-pressed', 'false');
    dialogNoButton.setAttribute('aria-pressed', 'true');
  }
});

closeDialogButton.addEventListener('click', () => photoDialog.close());
dialogYesButton.addEventListener('click', () => {
  setPhotoChoice(activeDialogPhotoId, true);
});
dialogNoButton.addEventListener('click', () => {
  setPhotoChoice(activeDialogPhotoId, false);
});

dialogPreviousButton.addEventListener('click', () => moveDialogPhoto(-1));
dialogNextButton.addEventListener('click', () => moveDialogPhoto(1));

photoDialog.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    moveDialogPhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

dialogImage.addEventListener('error', () => {
  dialogFilename.dataset.loading = 'false';
    setConnectionStatus(t('noLocalDisplay'), 'error');
});

photoDialog.addEventListener('click', (event) => {
  if (event.target === photoDialog) {
    photoDialog.close();
  }
});

window.addEventListener('beforeunload', releasePreviewUrls);

async function connectFolder({ reconnect = false } = {}) {
  const folderLink = folderLinkInput.value.trim();
  let folderReference;

  try {
    folderReference = reconnect && currentFolderId
      ? { id: currentFolderId, resourceKey: currentFolderResourceKey }
      : getFolderIdFromLink(folderLink);
  } catch (error) {
    setConnectionStatus(error.message, 'error');
    return;
  }

  setConnectionBusy(true);
  setConnectionStatus(t('checkFolder'));

  try {
    setConnectionStatus(t('loadingPreviews'));
    const folderData = await listJpegFilesInFolder(folderReference);
    const folderId = folderReference.id;

    releasePreviewUrls();
    pendingPhotoLoads.clear();
    currentFolderId = folderId;
    currentFolderResourceKey = folderReference.resourceKey ?? '';
    currentFolderName = folderData.folder.name;
    photos = folderData.files.map((file) => ({ ...file, previewError: '' }));
    selectedPhotoIds = restoreSelection(selectionStorageKey('drive', folderId), photos);
    folderNameLabel.textContent = currentFolderName;
    gallerySection.hidden = false;
    reconnectButton.hidden = false;
    activeFilter = 'ALL';

    for (const filterButton of document.querySelectorAll('[data-filter]')) {
      const isActive = filterButton.dataset.filter === activeFilter;
      filterButton.classList.toggle('is-active', isActive);
      filterButton.setAttribute('aria-pressed', String(isActive));
    }

    renderGallery();
    renderSelection();
    collapseConnectPanel();
    setConnectionStatus(
      photos.length === 0
        ? t('emptyDrive')
        : t('connected', { n: photos.length }),
      photos.length === 0 ? 'error' : 'success',
    );
  } catch (error) {
    setConnectionStatus(error instanceof Error ? localizeMessage(error.message) : t('connectionFailed'), 'error');
  } finally {
    setConnectionBusy(false);
  }
}

function loadLocalPhotos(fileList) {
  if (!fileList?.length) {
    return;
  }

  const localFiles = [...fileList].filter((file) =>
    file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name),
  );

  if (localFiles.length === 0) {
    setConnectionStatus(t('noLocalPhotos'), 'error');
    return;
  }

  releasePreviewUrls();
  pendingPhotoLoads.clear();
  currentFolderId = '';
  currentFolderName = t('headingLocal');
  photos = localFiles.map((file, index) => ({
    id: `local-${index}-${file.name}-${file.size}-${file.lastModified}`,
    name: file.name,
    mimeType: 'image/jpeg',
    localFile: file,
    previewUrl: '',
    previewError: '',
  }));
  selectedPhotoIds = restoreSelection(selectionStorageKey('local'), photos);
  folderNameLabel.textContent = currentFolderName;
  gallerySection.hidden = false;
  reconnectButton.hidden = true;
  activeFilter = 'ALL';

  for (const filterButton of document.querySelectorAll('[data-filter]')) {
    const isActive = filterButton.dataset.filter === activeFilter;
    filterButton.classList.toggle('is-active', isActive);
    filterButton.setAttribute('aria-pressed', String(isActive));
  }

  renderGallery();
  renderSelection();
  collapseConnectPanel();
  setConnectionStatus(
    photos.length === 1 ? t('localReadyOne') : t('localReady', { n: photos.length }),
    'success',
  );
}

function renderGallery() {
  imageObserver?.disconnect();
  imageObserver = createImageObserver();

  const visiblePhotos = photos.filter((photo) => {
    if (activeFilter === 'YES') {
      return selectedPhotoIds.has(photo.id);
    }

    if (activeFilter === 'NO') {
      return !selectedPhotoIds.has(photo.id);
    }

    return true;
  });

  photoCountLabel.textContent = t('countSummary', { total: photos.length, photoWord: t(photos.length === 1 ? 'photo' : 'photos', { n: photos.length }), selected: selectedPhotoIds.size });
  updateFilterCounts();
  photoGrid.replaceChildren();

  if (visiblePhotos.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.className = 'selection-empty';
    emptyMessage.textContent = activeFilter === 'YES'
      ? t('noSelected')
      : t('noFiltered');
    photoGrid.append(emptyMessage);
    return;
  }

  for (const photo of visiblePhotos) {
    const card = createPhotoCard(photo);
    photoGrid.append(card);
    const image = card.querySelector('img');

    if (photo.previewUrl) {
      image.src = photo.previewUrl;
      card.classList.add('is-loaded');
    } else if (imageObserver) {
      imageObserver.observe(image);
    } else {
      queuePreviewLoad(photo, image);
    }
  }
}

function updateFilterCounts() {
  const pickedCount = photos.filter((photo) => selectedPhotoIds.has(photo.id)).length;
  const counts = { ALL: photos.length, YES: pickedCount, NO: photos.length - pickedCount };

  for (const element of document.querySelectorAll('[data-filter-count]')) {
    element.textContent = String(counts[element.dataset.filterCount] ?? '');
  }
}

function createPhotoCard(photo) {
  const isSelected = selectedPhotoIds.has(photo.id);
  const card = document.createElement('article');
  card.className = `photo-card${photo.previewError ? ' has-image-error' : ''}${isSelected ? ' is-selected' : ''}`;
  card.setAttribute('role', 'listitem');

  const previewButton = document.createElement('button');
  previewButton.className = 'preview-open-button';
  previewButton.type = 'button';
  previewButton.dataset.previewPhoto = photo.id;
  previewButton.setAttribute('aria-label', t('openPreview', { name: photo.name }));

  const image = document.createElement('img');
  image.alt = t('previewOf', { name: photo.name });
  image.dataset.fileId = photo.id;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    if (useFallbackPreview(image, photo)) return;

    photo.previewError = t('previewError');
    const parentCard = image.closest('.photo-card');
    parentCard?.classList.add('has-image-error');
    const message = parentCard?.querySelector('.image-placeholder');
    if (message) message.textContent = photo.previewError;
  });
  previewButton.append(image);

  const placeholder = document.createElement('span');
  placeholder.className = 'image-placeholder';
  placeholder.textContent = photo.previewError || t('previewBrowse');
  previewButton.append(placeholder);

  const number = document.createElement('span');
  number.className = 'photo-number';
  number.setAttribute('aria-hidden', 'true');
  number.textContent = String(photos.indexOf(photo) + 1);
  previewButton.append(number);

  const footer = document.createElement('div');
  footer.className = 'photo-card-footer';

  const filename = document.createElement('span');
  filename.className = 'photo-filename';
  filename.title = photo.name;
  filename.textContent = photo.name;

  const choices = document.createElement('div');
  choices.className = 'choice-row';

  for (const [choice, label] of [['YES', 'yesFor'], ['NO', 'noFor']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `choice-button choice-${choice.toLowerCase()}`;
    button.dataset.choice = choice;
    button.dataset.photoId = photo.id;
    button.setAttribute('aria-pressed', String(choice === (isSelected ? 'YES' : 'NO')));
    button.innerHTML = choice === 'YES'
      ? `${thumbUpIcon}<span class="label-off">${t('pick')}</span><span class="label-on">${t('picked')}</span>`
      : thumbDownIcon;
    button.setAttribute('aria-label', t(label, { name: photo.name }));
    button.title = choice === 'YES' ? `${t('thumbsUp')}: ${t('markYes')}` : `${t('thumbsDown')}: ${t('markNo')}`;
    choices.append(button);
  }

  footer.append(filename, choices);
  card.append(previewButton, footer);

  return card;
}

function useFallbackPreview(imageElement, photo) {
  if (!photo?.fallbackPreviewUrls?.length) {
    return false;
  }

  photo.previewFallbackIndex ??= 0;
  const fallbackUrl = photo.fallbackPreviewUrls[photo.previewFallbackIndex];

  if (!fallbackUrl) return false;

  photo.previewFallbackIndex += 1;
  photo.previewUrl = fallbackUrl;
  imageElement.src = fallbackUrl;
  return true;
}

function createImageObserver() {
  if (!('IntersectionObserver' in window)) {
    return null;
  }

  return new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        const photo = photos.find((item) => item.id === entry.target.dataset.fileId);

        if (photo) {
          queuePreviewLoad(photo, entry.target);
        }
      }
    }
  }, { rootMargin: '450px 0px' });
}

function queuePreviewLoad(photo, imageElement) {
  if (photo.previewUrl) {
    imageElement.src = photo.previewUrl;
    imageElement.closest('.photo-card')?.classList.add('is-loaded');
    return;
  }

  if (photo.previewError) {
    return;
  }

  const previewPromise = getPreviewUrl(photo);
  previewPromise
    .then((previewUrl) => showPreview(imageElement, previewUrl))
    .catch((error) => {
      photo.previewError = localizeMessage(error.message);
      const card = imageElement.closest('.photo-card');

      if (card) {
        card.classList.add('has-image-error');
        card.querySelector('.image-placeholder').textContent = error.message;
      }

      if (error.message.includes('expired')) {
        setConnectionStatus(error.message, 'error');
      }
    })
    .catch(() => {});
}

function getPreviewUrl(photo) {
  if (photo.previewUrl) {
    return Promise.resolve(photo.previewUrl);
  }

  const existingLoad = pendingPhotoLoads.get(photo.id);

  if (existingLoad) {
    return existingLoad;
  }

  let previewPromise;
  if (!photo.localFile) {
    return Promise.reject(new Error('This photo has no preview link.'));
  }

  const imageBlob = Promise.resolve(photo.localFile);
  previewPromise = imageBlob
    .then((blob) => {
      if (!photos.includes(photo)) {
        throw new Error('The gallery changed before this preview loaded.');
      }

      photo.previewUrl = URL.createObjectURL(blob);
      return photo.previewUrl;
    })
    .finally(() => {
      if (pendingPhotoLoads.get(photo.id) === previewPromise) {
        pendingPhotoLoads.delete(photo.id);
      }
    });

  pendingPhotoLoads.set(photo.id, previewPromise);
  return previewPromise;
}

function showPreview(imageElement, previewUrl) {
  if (!imageElement.isConnected) {
    return;
  }

  imageElement.src = previewUrl;
  imageElement.closest('.photo-card')?.classList.add('is-loaded');
}

async function openPhotoPreview(photoId) {
  const photo = photos.find((item) => item.id === photoId);

  if (!photo) {
    return;
  }

  activeDialogPhotoId = photoId;
  const photoIndex = photos.findIndex((item) => item.id === photo.id);
  dialogFilename.textContent = photo.name;
  dialogPosition.textContent = t('position', { current: photoIndex + 1, total: photos.length });
  dialogImage.alt = t('previewOf', { name: photo.name });
  dialogImage.removeAttribute('src');
  dialogImage.hidden = true;
  dialogDriveFrame.removeAttribute('src');
  dialogDriveFrame.hidden = true;
  dialogFilename.dataset.loading = 'true';
  dialogYesButton.setAttribute('aria-pressed', String(selectedPhotoIds.has(photo.id)));
  dialogNoButton.setAttribute('aria-pressed', String(!selectedPhotoIds.has(photo.id)));

  if (!photoDialog.open) {
    photoDialog.showModal();
  }

  if (photo.drivePreviewUrl || photo.previewUrl) {
    showDialogPreview(photo);
    return;
  }

  try {
    await getPreviewUrl(photo);

    if (activeDialogPhotoId === photo.id) {
      showDialogPreview(photo);
    }
  } catch (error) {
    if (activeDialogPhotoId === photo.id) {
      dialogFilename.dataset.loading = 'false';
      setConnectionStatus(error.message, 'error');
    }
  }
}

function showDialogPreview(photo) {
  if (photo.drivePreviewUrl) {
    dialogDriveFrame.src = photo.drivePreviewUrl;
    dialogDriveFrame.hidden = false;
    dialogImage.hidden = true;
  } else {
    dialogImage.src = photo.previewUrl;
    dialogImage.hidden = false;
  }
  dialogFilename.dataset.loading = 'false';
}

function moveDialogPhoto(direction) {
  if (!activeDialogPhotoId || photos.length < 2) return;

  const currentIndex = photos.findIndex((photo) => photo.id === activeDialogPhotoId);
  if (currentIndex < 0) return;

  const nextIndex = (currentIndex + direction + photos.length) % photos.length;
  openPhotoPreview(photos[nextIndex].id);
}

function setPhotoChoice(photoId, isSelected) {
  if (!photoId) {
    return;
  }

  if (isSelected) {
    selectedPhotoIds.add(photoId);
  } else {
    selectedPhotoIds.delete(photoId);
  }

  saveSelection();
  renderGallery();
  renderSelection();

  if (photoDialog.open && activeDialogPhotoId === photoId) {
    dialogYesButton.setAttribute('aria-pressed', String(isSelected));
    dialogNoButton.setAttribute('aria-pressed', String(!isSelected));
  }
}

function renderSelection() {
  const selectedPhotos = photos
    .filter((photo) => selectedPhotoIds.has(photo.id))
    .sort((first, second) => first.name.localeCompare(second.name, undefined, { numeric: true, sensitivity: 'base' }));

  selectionCount.textContent = t(selectedPhotos.length === 1 ? 'photo' : 'photos', { n: selectedPhotos.length });
  selectionEmpty.hidden = selectedPhotos.length > 0;
  selectionDetails.hidden = selectedPhotos.length === 0;

  if (selectedPhotos.length === 0) {
    selectionDetails.open = false;
  }
  selectedPhotoList.replaceChildren();

  for (const photo of selectedPhotos) {
    const item = document.createElement('li');
    const name = document.createElement('span');
    const removeButton = document.createElement('button');
    name.textContent = photo.name;
    removeButton.type = 'button';
    removeButton.className = 'remove-choice-button';
    removeButton.dataset.removePhoto = photo.id;
    removeButton.textContent = t('remove');
    item.append(name, removeButton);
    selectedPhotoList.append(item);
  }

  const hasSelection = selectedPhotos.length > 0;
  clearSelectionButton.disabled = !hasSelection;
  copyListButton.disabled = !hasSelection;
  whatsappButton.disabled = !hasSelection;
  photoCountLabel.textContent = t('countSummary', { total: photos.length, photoWord: t(photos.length === 1 ? 'photo' : 'photos', { n: photos.length }), selected: selectedPhotos.length });
}

function selectionIdentity(photo) {
  if (photo.localFile) {
    return `local:${photo.localFile.name}\u001f${photo.localFile.size}\u001f${photo.localFile.lastModified}`;
  }

  return `drive:${photo.id}`;
}

function selectionStorageKey(source, folderId = '') {
  if (source === 'drive') {
    return `photo-picker:selection:drive:${folderId}`;
  }

  const gallerySignature = photos
    .map(selectionIdentity)
    .sort()
    .join('\u001e');
  let firstHash = 2166136261;
  let secondHash = 2166136261;

  for (let index = 0; index < gallerySignature.length; index += 1) {
    const character = gallerySignature.charCodeAt(index);
    firstHash = Math.imul(firstHash ^ character, 16777619);
    secondHash = Math.imul(secondHash ^ (character + index), 16777619);
  }

  const signature = `${(firstHash >>> 0).toString(16)}${(secondHash >>> 0).toString(16)}`;
  return `photo-picker:selection:local:${signature}`;
}

function restoreSelection(storageKey, galleryPhotos) {
  try {
    const savedIdentities = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(savedIdentities)) return new Set();
    const savedSet = new Set(savedIdentities.filter((identity) => typeof identity === 'string'));

    return new Set(
      galleryPhotos
        .filter((photo) => savedSet.has(selectionIdentity(photo)))
        .map((photo) => photo.id),
    );
  } catch {
    return new Set();
  }
}

function saveSelection() {
  if (!photos.length) return;

  try {
    const storageKey = selectionStorageKey(currentFolderId ? 'drive' : 'local', currentFolderId);
    const savedIdentities = photos
      .filter((photo) => selectedPhotoIds.has(photo.id))
      .map(selectionIdentity);

    if (savedIdentities.length) {
      localStorage.setItem(storageKey, JSON.stringify(savedIdentities));
    } else {
      localStorage.removeItem(storageKey);
    }

    selectionSaveNote.textContent = t('selectionSaveNote');
  } catch {
    selectionSaveNote.textContent = t('selectionSaveError');
    selectionDetails.open = true;
  }
}

function collapseConnectPanel() {
  connectPanel.dataset.connected = 'true';
  setConnectPanelExpanded(false);
}

function setConnectPanelExpanded(isExpanded) {
  connectPanel.classList.toggle('is-collapsed', !isExpanded);
  changeSourceButton.setAttribute('aria-expanded', String(isExpanded));
  changeSourceLabel.textContent = isExpanded ? t('collapseSource') : t('expandSource');
}

function buildSelectionMessage() {
  const selectedNames = photos
    .filter((photo) => selectedPhotoIds.has(photo.id))
    .sort((first, second) => first.name.localeCompare(second.name, undefined, { numeric: true, sensitivity: 'base' }))
    .map((photo) => photo.name);

  return [
    t('selectedPhotos', { n: selectedNames.length }),
    `${t('gallery')}: ${currentFolderName}`,
    '',
    ...selectedNames,
  ].join('\n');
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const temporaryInput = document.createElement('textarea');
  temporaryInput.value = value;
  temporaryInput.style.position = 'fixed';
  temporaryInput.style.opacity = '0';
  document.body.append(temporaryInput);
  temporaryInput.select();
  const copied = document.execCommand('copy');
  temporaryInput.remove();

  if (!copied) {
    throw new Error('Clipboard access is unavailable.');
  }
}

function setConnectionBusy(isBusy) {
  connectButton.disabled = isBusy;
  reconnectButton.disabled = isBusy;
  localPhotoButton.disabled = isBusy;
  connectButton.textContent = isBusy ? t('loading') : t('loadFolder');
}

function setConnectionStatus(message, kind = '') {
  connectionStatus.textContent = localizeMessage(message);
  connectionStatus.dataset.kind = kind;

  if (kind === 'success') {
    sourceSummary.textContent = connectionStatus.textContent;
    sourceSummary.hidden = false;
  }
}

function setShareStatus(message, kind = '') {
  shareStatus.textContent = message;
  shareStatus.dataset.kind = kind;
}

function releasePreviewUrls() {
  imageObserver?.disconnect();

  for (const photo of photos) {
    if (photo.previewUrl) {
      URL.revokeObjectURL(photo.previewUrl);
      photo.previewUrl = '';
    }
  }
}
