import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js';
import {
  browserLocalPersistence,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js';
import { FIREBASE_CONFIG } from './config.js';

const configIsReady = Boolean(
  FIREBASE_CONFIG.apiKey
  && FIREBASE_CONFIG.apiKey !== 'PASTE_FIREBASE_WEB_API_KEY'
  && FIREBASE_CONFIG.authDomain
  && FIREBASE_CONFIG.projectId
  && FIREBASE_CONFIG.appId
  && FIREBASE_CONFIG.appId !== 'PASTE_FIREBASE_WEB_APP_ID',
);

export const firebaseAuthConfigured = configIsReady;
export const firebaseAuth = configIsReady
  ? getAuth(initializeApp(FIREBASE_CONFIG))
  : null;

export function watchFirebaseUser(onChange, onError) {
  if (!firebaseAuth) return () => {};
  return onAuthStateChanged(firebaseAuth, onChange, onError);
}

export async function signInToFirebase(email, password) {
  if (!firebaseAuth) throw new Error('firebase/not-configured');
  await setPersistence(firebaseAuth, browserLocalPersistence);
  return signInWithEmailAndPassword(firebaseAuth, email, password);
}

export async function signOutFromFirebase() {
  if (!firebaseAuth) return;
  return signOut(firebaseAuth);
}
