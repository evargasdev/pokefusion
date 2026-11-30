import { Component, input, output } from '@angular/core';
import { Pokemon } from '../../../../core/models/pokemon.model';

@Component({
  selector: 'app-pokemon-selector',
  standalone: true,
  templateUrl: './pokemon-selector.html',
  styleUrl: './pokemon-selector.css',
})
export class PokemonSelector {
  readonly inputId = input.required<string>();
  readonly listId = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input('Busca por nombre (por ejemplo, pikachu)');
  readonly options = input<string[]>([]);
  readonly selectedPokemon = input<Pokemon | null>(null);
  readonly selectionChange = output<string>();

  inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
