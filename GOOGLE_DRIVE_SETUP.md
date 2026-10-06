# Public Google Drive folders

This MVP reads JPEG previews from folders that are shared as **Anyone with the link – Viewer**.
It does not use Google sign-in or an app backend. Google Drive serves the images to the visitor's
browser, so visitors use their own internet connection/data. The app does not upload or store the
photos or selection. Choices remain in the open page until the visitor copies the list or opens
WhatsApp.

## Configure the Drive API key

1. Create or choose a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable the [Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com).
3. Create an API key under **APIs & Services → Credentials**.
4. Restrict the key to the **Google Drive API**.
5. Under **Website restrictions**, add the exact origins where the app runs, such as
   `http://localhost:5500` for local development and your production HTTPS origin when hosted.
   Origins must match the site's scheme, hostname, and port.
6. Copy the key into `GOOGLE_DRIVE_API_KEY` in `js/config.js`.

The key is visible in the browser because this is a static app. Website and API restrictions
limit where it can be used. Do not commit a broadly unrestricted key or put private credentials
in frontend code.

## Share a folder with a client

In Google Drive, open the folder's sharing settings and set **General access** to
**Anyone with the link – Viewer**. Copy its folder link into the app. Anyone who gets that link
can view the folder's contents, so this mode is unsuitable for photos that must remain private
to a named Google account. A folder shared only with a particular email requires OAuth or a
backend and is not supported by this MVP.

The app lists JPEGs directly inside that folder. Gallery cards use Drive's image preview route;
opening a photo uses Drive's embedded file viewer, with a link to open the file in Drive itself
for its full viewer controls. Images load directly in the visitor's browser. The app does not
download originals to an app server.

## Current MVP limits

- Only JPEGs directly inside the linked folder are listed; nested folders are not scanned.
- Only public link-shared folders work. Google API restrictions, quota, or Drive sharing rules
  can still prevent listing or displaying a file.
- Photo choices are kept in page memory. Reloading or closing the page clears them.
- WhatsApp opens with a pre-filled message; the client must review and send it.
- The local JPEG picker is available for testing selection and WhatsApp without Drive setup.
  Local photos stay in the browser and are not uploaded.

## Try local selection mode

1. Serve the site from a local web server.
2. Click **Choose local JPEGs** and select preview images.
3. Mark photos Yes or No, review the selection list, then copy it or open WhatsApp.

Google documentation:

- [Search for files and folders](https://developers.google.com/workspace/drive/api/guides/search-files)
- [Create and use API keys](https://cloud.google.com/docs/authentication/api-keys)
- [Drive API usage limits](https://developers.google.com/workspace/drive/api/guides/limits)
