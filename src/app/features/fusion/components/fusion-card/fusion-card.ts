import { Component, input, output } from '@angular/core';
import { PokemonFusion } from '../../../../core/models/pokemon.model';

@Component({
  selector: 'app-fusion-card',
  standalone: true,
  templateUrl: './fusion-card.html',
  styleUrl: './fusion-card.css',
})
export class FusionCard {
  readonly fusion = input<PokemonFusion | null>(null);
  readonly isFavorite = input(false);
  readonly favoriteToggle = output<void>();
  readonly refusion = output<void>();
}
