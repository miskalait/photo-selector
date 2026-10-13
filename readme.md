# AUREV CREATIVE Photo Picker

A browser-based tool for clients to review photos in a Google Drive folder, mark the photos they want edited, and share the selected filenames with the photographer.
https://aurev-creative.web.app/

![AUREV CREATIVE photo gallery with photo choices and the selected photos panel](images/screenshot.png)

## Features

- Load JPEGs from a Google Drive folder
- Mark photos as selected or not selected
- Review photos in a larger preview
- Save selections in the current browser
- Copy or share selected filenames through WhatsApp
- English and Indonesian languages
- Firebase Authentication sign-in

## How it works

The app loads photos directly from Google Drive. It does not upload or store the original photos.

Selections are saved in the browser being used. They are not sent to a server, so opening the gallery on another device or browser will not show the same saved selections.

The Drive folder must be shared as **Anyone with the link — Viewer**. Anyone who has that folder link may be able to view its contents.

## Setup

1. Add the Firebase web app settings and shared login account details in `js/config.js` and `public/js/config.js`.
2. Add a Google Drive API key to both config files. Restrict the key to the Google Drive API and the website’s domains.
3. Enable Email/Password sign-in in Firebase Authentication.
4. Set Firebase Hosting to use the `public` directory.

Do not put passwords in the config files. API keys used in browser code are visible to visitors, so restrict them.

## Local preview

Open the project with a local web server, such as the VS Code Live Server extension. Opening `index.html` directly as a file may prevent browser modules from loading.

## Deploy

```powershell
firebase deploy --only hosting
