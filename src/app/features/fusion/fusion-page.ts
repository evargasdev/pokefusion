import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, computed, DestroyRef, inject, signal, WritableSignal } from '@angular/core';
import { Pokemon } from '../../core/models/pokemon.model';
import { PokemonFusion } from '../../core/models/pokemon.model';
import { FusionService } from '../../core/services/fusion.service';
import { PokeApiService } from '../../core/services/pokeapi.service';
import { STORAGE_SERVICE } from '../../core/services/storage.service';
import { FavoritesList } from './components/favorites-list/favorites-list';
import { FusionCard } from './components/fusion-card/fusion-card';
import { PokemonSelector } from './components/pokemon-selector/pokemon-selector';

@Component({
  selector: 'app-fusion-page',
  standalone: true,
  imports: [PokemonSelector, FusionCard, FavoritesList],
  templateUrl: './fusion-page.html',
  styleUrl: './fusion-page.css',
})
export class FusionPage {
  private readonly pokeApi = inject(PokeApiService);
  private readonly fusionService = inject(FusionService);
  private readonly storage = inject(STORAGE_SERVICE);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pendingPokemonRequests = signal(0);

  readonly pokemonNames = signal<string[]>([]);
  readonly firstPokemon = signal<Pokemon | null>(null);
  readonly secondPokemon = signal<Pokemon | null>(null);
  readonly thirdPokemon = signal<Pokemon | null>(null);
  private readonly pokemonBySlot: Record<
    'first' | 'second' | 'third',
    WritableSignal<Pokemon | null>
  > = {
    first: this.firstPokemon,
    second: this.secondPokemon,
    third: this.thirdPokemon,
  };
  private readonly requestIds: Record<'first' | 'second' | 'third', number> = {
    first: 0,
    second: 0,
    third: 0,
  };
  readonly fusion = signal<PokemonFusion | null>(null);
  readonly favorites = signal<PokemonFusion[]>([]);
  readonly loadingFavorites = signal(true);
  readonly loadingNames = signal(true);
  readonly loadingPokemon = computed(() => this.pendingPokemonRequests() > 0);
  readonly errorMessage = signal('');
  readonly canFuse = computed(
    () =>
      !!this.firstPokemon() &&
      !!this.secondPokemon() &&
      !!this.thirdPokemon() &&
      !this.loadingPokemon(),
  );
  readonly isCurrentFavorite = computed(() => {
    const currentFusion = this.fusion();
    return !!currentFusion && this.favorites().some(({ id }) => id === currentFusion.id);
  });

  constructor() {
    this.loadPokemonNames();
    this.loadFavorites();
  }

  async selectPokemon(
    slot: 'first' | 'second' | 'third',
    name: string,
  ): Promise<void> {
    const normalizedName = name.trim().toLowerCase();
    const requestId = ++this.requestIds[slot];
    const selectedSignal = this.pokemonBySlot[slot];
    selectedSignal.set(null);
    this.fusion.set(null);
    this.errorMessage.set('');
    if (!normalizedName) {
      return;
    }

    this.pendingPokemonRequests.update((count) => count + 1);
    try {
      const pokemon = await this.pokeApi.getPokemon(normalizedName);
      const latestRequestId = this.requestIds[slot];
      if (requestId === latestRequestId) {
        selectedSignal.set(pokemon);
      }
    } catch (error: unknown) {
      const latestRequestId = this.requestIds[slot];
      if (requestId === latestRequestId) {
        this.errorMessage.set(this.getErrorMessage(error));
      }
    } finally {
      this.pendingPokemonRequests.update((count) => count - 1);
    }
  }

  refuseInRandomOrder(): void {
    const first = this.firstPokemon();
    const second = this.secondPokemon();
    const third = this.thirdPokemon();
    if (!first || !second || !third) {
      this.errorMessage.set('Selecciona tres Pokémon antes de refusionarlos.');
      return;
    }

    const orders: Array<[Pokemon, Pokemon, Pokemon]> = [
      [second, first, third],
      [first, third, second],
      [third, second, first],
      [second, third, first],
      [third, first, second],
    ];
    const randomOrder = orders[Math.floor(Math.random() * orders.length)];
    if (!randomOrder) {
      this.errorMessage.set('No se pudo generar un nuevo orden para la fusión.');
      return;
    }

    this.firstPokemon.set(randomOrder[0]);
    this.secondPokemon.set(randomOrder[1]);
    this.thirdPokemon.set(randomOrder[2]);
    this.createFusion();
  }

  async randomizeTeam(): Promise<void> {
    const randomNames = this.getRandomPokemonNames();
    if (!randomNames) {
      this.errorMessage.set('No hay suficientes Pokémon para aleatorizar el equipo.');
      return;
    }

    await Promise.all([
      this.selectPokemon('first', randomNames[0]),
      this.selectPokemon('second', randomNames[1]),
      this.selectPokemon('third', randomNames[2]),
    ]);
  }

  createFusion(): void {
    const firstPokemon = this.firstPokemon();
    const secondPokemon = this.secondPokemon();
    const thirdPokemon = this.thirdPokemon();
    if (!firstPokemon || !secondPokemon || !thirdPokemon) {
      this.errorMessage.set('Selecciona tres Pokémon antes de fusionarlos.');
      return;
    }

    this.fusion.set(this.fusionService.createFusion(firstPokemon, secondPokemon, thirdPokemon));
    this.errorMessage.set('');
  }

  async toggleFavorite(): Promise<void> {
    const currentFusion = this.fusion();
    if (!currentFusion) {
      return;
    }

    try {
      if (this.isCurrentFavorite()) {
        await this.storage.removeFavorite(currentFusion.id);
      } else {
        await this.storage.saveFavorite(currentFusion);
      }
      this.errorMessage.set('');
    } catch (error: unknown) {
      this.errorMessage.set(`No se pudo actualizar favoritos: ${this.getErrorMessage(error)}`);
    }
  }

  async removeFavorite(fusionId: string): Promise<void> {
    try {
      await this.storage.removeFavorite(fusionId);
    } catch (error: unknown) {
      this.errorMessage.set(`No se pudo eliminar el favorito: ${this.getErrorMessage(error)}`);
    }
  }

  restoreFavorite(favorite: PokemonFusion): void {
    this.firstPokemon.set(favorite.firstPokemon);
    this.secondPokemon.set(favorite.secondPokemon);
    this.thirdPokemon.set(favorite.thirdPokemon);
    this.fusion.set(favorite);
    this.errorMessage.set('');
  }

  private async loadPokemonNames(): Promise<void> {
    this.loadingNames.set(true);
    try {
      this.pokemonNames.set(await this.pokeApi.getPokemonNames());
    } catch (error: unknown) {
      this.errorMessage.set(`No se pudo cargar la Pokédex: ${this.getErrorMessage(error)}`);
    } finally {
      this.loadingNames.set(false);
    }
  }

  private getRandomPokemonNames(): [string, string, string] | null {
    const names = [...this.pokemonNames()];
    if (names.length < 3) {
      return null;
    }

    for (let index = names.length - 1; index > 0; index--) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      const currentName = names[index];
      const randomName = names[randomIndex];
      if (currentName && randomName) {
        names[index] = randomName;
        names[randomIndex] = currentName;
      }
    }

    const [first, second, third] = names;
    return first && second && third ? [first, second, third] : null;
  }

  private loadFavorites(): void {
    this.storage
      .getFavorites()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (favorites) => {
          this.favorites.set(favorites);
          this.loadingFavorites.set(false);
        },
        error: (error: unknown) => {
          this.loadingFavorites.set(false);
          this.errorMessage.set(
            `No se pudieron cargar los favoritos: ${this.getErrorMessage(error)}`,
          );
        },
      });
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.status === 404
        ? 'No encontramos ese Pokémon. Revisa el nombre e inténtalo de nuevo.'
        : 'No se pudo conectar con PokéAPI. Comprueba tu conexión e inténtalo de nuevo.';
    }
    return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
  }
}
