import { Component, input, output } from '@angular/core';
import { PokemonFusion } from '../../../../core/models/pokemon.model';

@Component({
  selector: 'app-favorites-list',
  standalone: true,
  templateUrl: './favorites-list.html',
  styleUrl: './favorites-list.css',
})
export class FavoritesList {
  readonly favorites = input<PokemonFusion[]>([]);
  readonly loading = input(false);
  readonly select = output<PokemonFusion>();
  readonly remove = output<string>();
}
