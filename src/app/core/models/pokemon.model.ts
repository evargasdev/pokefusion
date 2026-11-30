export interface PokemonStat {
  name: string;
  value: number;
}

export interface Pokemon {
  id: number;
  name: string;
  image: string | null;
  types: string[];
  abilities: string[];
  moves: string[];
  stats: PokemonStat[];
}

export interface PokemonFusion {
  id: string;
  name: string;
  firstPokemon: Pokemon;
  secondPokemon: Pokemon;
  thirdPokemon: Pokemon;
  abilities: string
  moves: string[];
  types: string[];
  stats: PokemonStat[];
}

export interface PokemonListResponse {
  results: Array<{
    name: string;
    url: string;
  }>;
}

export interface PokemonResponse {
  id: number;
  name: string;
  sprites: {
    other?: {
      'official-artwork'?: {
        front_default: string | null;
      };
    };
    front_default: string | null;
  };
  abilities: Array<{
    slot: number;
    ability: {
      name: string;
    };
  }>;
  moves: Array<{
    move: {
      name: string;
    };
  }>;
  types: Array<{
    type: {
      name: string;
    };
  }>;
  stats: Array<{
    base_stat: number;
    stat: {
      name: string;
    };
  }>;
}
