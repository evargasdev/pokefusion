import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Pokemon, PokemonListResponse, PokemonResponse } from '../models/pokemon.model';

@Injectable({ providedIn: 'root' })
export class PokeApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://pokeapi.co/api/v2/pokemon';

  async getPokemonNames(limit = 151): Promise<string[]> {
    const response = await firstValueFrom(
      this.http.get<PokemonListResponse>(`${this.baseUrl}?limit=${limit}`),
    );
    return response.results.map(({ name }) => name);
  }

  async getPokemon(name: string): Promise<Pokemon> {
    const normalizedName = name;
    if (!normalizedName) {
      throw new Error('Escribe el nombre de un Pokémon.');
    }

    const response = await firstValueFrom(
      this.http.get<PokemonResponse>(`${this.baseUrl}/${encodeURIComponent(normalizedName)}`),
    );

    return {
      id: response.id,
      name: response.name,
      image:
        response.sprites.other?.['official-artwork']?.front_default ??
        response.sprites.front_default,
      abilities: response.abilities.map(({ ability }) => ability.name),
      moves: response.moves.map(({ move }) => move.name),
      types: response.types.map(({ type }) => type.name),
      stats: response.stats.map(({ base_stat, stat }) => ({
        name: stat.name,
        value: base_stat,
      })),
    };
  }
}
