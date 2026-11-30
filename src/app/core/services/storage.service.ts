import { InjectionToken, Injectable, inject } from '@angular/core';
import { Auth, authState, signInAnonymously, User } from '@angular/fire/auth';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  setDoc,
  deleteDoc,
  query,
  orderBy,
} from '@angular/fire/firestore';
import { defer, firstValueFrom, from, map, Observable, switchMap } from 'rxjs';
import { Pokemon, PokemonFusion, PokemonStat } from '../models/pokemon.model';

export interface StorageService {
  getFavorites(): Observable<PokemonFusion[]>;
  saveFavorite(fusion: PokemonFusion): Promise<void>;
  removeFavorite(fusionId: string): Promise<void>;
}

export const STORAGE_SERVICE = new InjectionToken<StorageService>(
  'PokéFusion storage service',
);

type StoredPokemon = Omit<Pokemon, 'moves'> & { moves?: string[] };
type StoredPokemonFusion = Omit<
  PokemonFusion,
  'moves' | 'firstPokemon' | 'secondPokemon' | 'thirdPokemon'
> & {
  moves?: string[];
  firstPokemon: StoredPokemon;
  secondPokemon: StoredPokemon;
  thirdPokemon: StoredPokemon;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

function isPokemonStat(value: unknown): value is PokemonStat {
  return (
    isRecord(value) &&
    typeof value['name'] === 'string' &&
    typeof value['value'] === 'number'
  );
}

function isStoredPokemon(value: unknown): value is StoredPokemon {
  return (
    isRecord(value) &&
    typeof value['id'] === 'number' &&
    typeof value['name'] === 'string' &&
    (typeof value['image'] === 'string' || value['image'] === null) &&
    isStringArray(value['abilities']) &&
    (value['moves'] === undefined || isStringArray(value['moves'])) &&
    isStringArray(value['types']) &&
    Array.isArray(value['stats']) &&
    value['stats'].every(isPokemonStat)
  );
}

function isStoredPokemonFusion(value: unknown): value is StoredPokemonFusion {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    typeof value['name'] === 'string' &&
    typeof value['abilities'] === 'string' &&
    (value['moves'] === undefined || isStringArray(value['moves'])) &&
    isStoredPokemon(value['firstPokemon']) &&
    isStoredPokemon(value['secondPokemon']) &&
    isStoredPokemon(value['thirdPokemon']) &&
    isStringArray(value['types']) &&
    Array.isArray(value['stats']) &&
    value['stats'].every(isPokemonStat)
  );
}

function parsePokemonFusionArray(value: unknown): PokemonFusion[] {
  if (!Array.isArray(value) || !value.every(isStoredPokemonFusion)) {
    throw new Error('Los favoritos en Firestore tienen un formato inválido.');
  }

  return value.map((fusion) => ({
    ...fusion,
    moves: fusion.moves ?? [],
    firstPokemon: { ...fusion.firstPokemon, moves: fusion.firstPokemon.moves ?? [] },
    secondPokemon: { ...fusion.secondPokemon, moves: fusion.secondPokemon.moves ?? [] },
    thirdPokemon: { ...fusion.thirdPokemon, moves: fusion.thirdPokemon.moves ?? [] },
  }));
}

@Injectable()
export class FirestoreStorageService implements StorageService {
  private readonly firestore = inject(Firestore);
  private readonly auth = inject(Auth);
  private signInPromise: Promise<User> | null = null;

  getFavorites(): Observable<PokemonFusion[]> {
    return defer(() => from(this.getAuthenticatedUser())).pipe(
      switchMap((user) => {
        const favoritesRef = collection(
          this.firestore,
          `users/${user.uid}/favorites`,
        );
        const favoritesQuery = query(favoritesRef, orderBy('createdAt', 'desc'));
        return collectionData(favoritesQuery);
      }),
      map((data: unknown) => parsePokemonFusionArray(data)),
    );
  }

  async saveFavorite(fusion: PokemonFusion): Promise<void> {
    const user = await this.getAuthenticatedUser();
    const fusionDocRef = doc(
      this.firestore,
      `users/${user.uid}/favorites/${fusion.id}`,
    );

    await setDoc(fusionDocRef, {
      ...fusion,
      createdAt: Date.now(),
    });
  }

  async removeFavorite(fusionId: string): Promise<void> {
    const user = await this.getAuthenticatedUser();
    const fusionDocRef = doc(
      this.firestore,
      `users/${user.uid}/favorites/${fusionId}`,
    );
    await deleteDoc(fusionDocRef);
  }

  private getAuthenticatedUser(): Promise<User> {
    if (!this.signInPromise) {
      this.signInPromise = firstValueFrom(authState(this.auth)).then(async (user) => {
        if (user) {
          return user;
        }
        return (await signInAnonymously(this.auth)).user;
      })
        .finally(() => {
          this.signInPromise = null;
        });
    }

    return this.signInPromise;
  }
}