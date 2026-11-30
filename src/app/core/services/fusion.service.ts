import { Injectable } from '@angular/core';
import { Pokemon, PokemonFusion, PokemonStat } from '../models/pokemon.model';

@Injectable({ providedIn: 'root' })
export class FusionService {
  createFusion(firstPokemon: Pokemon, secondPokemon: Pokemon, thirdPokemon: Pokemon) {
    const name = this.createName(firstPokemon.name, secondPokemon.name, thirdPokemon.name);
    const stats = this.getStats(firstPokemon.stats, secondPokemon.stats, thirdPokemon.stats);
    const types = this.getTypes(firstPokemon.types, thirdPokemon.types);

    return {
      id: `${firstPokemon.id}-${secondPokemon.id}-${thirdPokemon.id}`,
      name,
      firstPokemon,
      secondPokemon,
      thirdPokemon,
      abilities: secondPokemon.abilities[0],
      moves: this.getRandomMoves(secondPokemon.moves, 4),
      types,
      stats,
    };
  }

  private createName(firstName: string, secondName: string, thirdName: string): string {
    const firstPart = firstName.slice(0, Math.ceil(firstName.length / 2));
    const secondPart = secondName.slice(
      Math.floor(secondName.length / 4),
      Math.ceil((secondName.length * 3) / 4),
    );
    const thirdPart = thirdName.slice(Math.floor(thirdName.length / 2));
    return `${firstPart}${secondPart}${thirdPart}`;
  }

  private getStats(
    firstStats: PokemonStat[],
    secondStats: PokemonStat[],
    thirdStats: PokemonStat[],
  ): PokemonStat[] {
    return firstStats.map((stat) => {
      const secondStat = secondStats.find((secondStat) => secondStat.name === stat.name);
      const thirdStat = thirdStats.find((thirdStat) => thirdStat.name === stat.name);

      return {
        name: stat.name,
        value:
          secondStat && thirdStat
            ? Math.round((stat.value + secondStat.value + thirdStat.value) / 3)
            : stat.value,
      };
    });
  }

  private getTypes(firstTypes: string[], thirdTypes: string[]): string[] {
    const types = [firstTypes[0]];
    const thirdType = thirdTypes[1] ?? thirdTypes[0];

    if (thirdType && thirdType !== firstTypes[0]) {
      types.push(thirdType);
    }

    return types;
  }

  private getRandomMoves(moves: string[], count: number): string[] {
    const remainingMoves = [...moves];
    const selectedMoves: string[] = [];

    while (selectedMoves.length < count && remainingMoves.length > 0) {
      const randomIndex = Math.floor(Math.random() * remainingMoves.length);
      selectedMoves.push(remainingMoves.splice(randomIndex, 1)[0]);
    }

    return selectedMoves;
  }
}
