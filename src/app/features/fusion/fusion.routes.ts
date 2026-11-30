import { getAuth, provideAuth } from '@angular/fire/auth';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { Routes } from '@angular/router';
import type { FirebaseOptions } from 'firebase/app';
import { FirestoreStorageService, STORAGE_SERVICE } from '../../core/services/storage.service';

function getRequiredFirebaseValue(name: string, value: string | undefined): string {
  if (!value?.trim()) {
    throw new Error(`Falta la variable ${name} en .env.`);
  }

  return value;
}

function getFirebaseConfig(): FirebaseOptions {
  return {
    apiKey: getRequiredFirebaseValue(
      'NG_APP_FIREBASE_API_KEY',
      _NGX_ENV_.NG_APP_FIREBASE_API_KEY,
    ),
    authDomain: getRequiredFirebaseValue(
      'NG_APP_FIREBASE_AUTH_DOMAIN',
      _NGX_ENV_.NG_APP_FIREBASE_AUTH_DOMAIN,
    ),
    projectId: getRequiredFirebaseValue(
      'NG_APP_FIREBASE_PROJECT_ID',
      _NGX_ENV_.NG_APP_FIREBASE_PROJECT_ID,
    ),
    storageBucket: getRequiredFirebaseValue(
      'NG_APP_FIREBASE_STORAGE_BUCKET',
      _NGX_ENV_.NG_APP_FIREBASE_STORAGE_BUCKET,
    ),
    messagingSenderId: getRequiredFirebaseValue(
      'NG_APP_FIREBASE_MESSAGING_SENDER_ID',
      _NGX_ENV_.NG_APP_FIREBASE_MESSAGING_SENDER_ID,
    ),
    appId: getRequiredFirebaseValue(
      'NG_APP_FIREBASE_APP_ID',
      _NGX_ENV_.NG_APP_FIREBASE_APP_ID,
    ),
  };
}

const firebaseConfig = getFirebaseConfig();

export const fusionRoutes: Routes = [
  {
    path: '',
    providers: [
      provideFirebaseApp(() => initializeApp(firebaseConfig)),
      provideAuth(() => getAuth()),
      provideFirestore(() => getFirestore()),
      { provide: STORAGE_SERVICE, useClass: FirestoreStorageService },
    ],
    loadComponent: () => import('./fusion-page').then(({ FusionPage }) => FusionPage),
  },
];
