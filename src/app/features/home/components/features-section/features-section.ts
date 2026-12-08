import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface FeatureStep {
  number: number;
  title: string;
  description: string;
}

@Component({
  selector: 'app-features-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './features-section.html',
  styleUrl: './features-section.scss',
})
export class FeaturesSectionComponent {
  readonly steps: FeatureStep[] = [
    {
      number: 1,
      title: 'Cuéntanos qué sucede',
      description:
        'Indica si perdiste una mascota, encontraste una o buscas darla en adopción.',
    },
    {
      number: 1,
      title: 'Cuéntanos qué sucede',
      description:
        'Indica si perdiste una mascota, encontraste una o buscas darla en adopción.',
    },
    {
      number: 1,
      title: 'Cuéntanos qué sucede',
      description:
        'Indica si perdiste una mascota, encontraste una o buscas darla en adopción.',
    },
    {
      number: 1,
      title: 'Cuéntanos qué sucede',
      description:
        'Indica si perdiste una mascota, encontraste una o buscas darla en adopción.',
    },
  ];
}
