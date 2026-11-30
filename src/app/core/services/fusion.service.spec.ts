import { afterEach, describe, expect, it, vi } from 'vitest';
import { Pokemon } from '../models/pokemon.model';
import { FusionService } from './fusion.service';

function createPokemon(
  id: number,
  name: string,
  types: string[],
  stats: number[],
  moves: string[],
): Pokemon {
  return {
    id,
    name,
    image: null,
    types,
    abilities: [`${name}-ability`],
    moves,
    stats: stats.map((value, index) => ({ name: `stat-${index}`, value })),
  };
}

describe('FusionService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a fusion using the name, type, stat, and move rules', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const first = createPokemon(1, 'abcd', ['grass', 'poison'], [30, 60], []);
    const second = createPokemon(2, 'wxyz', ['fire'], [60, 45], [
      'scratch',
      'ember',
      'growl',
      'tackle',
      'water-gun',
    ]);
    const third = createPokemon(3, '1234', ['water', 'steel'], [90, 75], []);

    const fusion = new FusionService().createFusion(first, second, third);

    expect(fusion.id).toBe('1-2-3');
    expect(fusion.name).toBe('abxy34');
    expect(fusion.types).toEqual(['grass', 'steel']);
    expect(fusion.stats.map(({ value }) => value)).toEqual([60, 60]);
    expect(fusion.abilities).toBe('wxyz-ability');
    expect(fusion.moves).toEqual(['scratch', 'ember', 'growl', 'tackle']);
  });

  it('returns the available moves when the source has fewer than four', () => {
    const first = createPokemon(1, 'one', ['grass'], [30], []);
    const second = createPokemon(2, 'two', ['fire'], [60], ['ember']);
    const third = createPokemon(3, 'three', ['water'], [90], []);

    const fusion = new FusionService().createFusion(first, second, third);

    expect(fusion.moves).toEqual(['ember']);
  });
});
