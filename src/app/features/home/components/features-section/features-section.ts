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
      number: 2,
      title: 'Comparte su información',
      description:
        'Añade una fotografía y los detalles necesarios para que puedan identificarla.',
    },
    {
      number: 3,
      title: 'Haz visible tu publicación',
      description:
        'Comparte el reporte para que más personas puedan verlo y ayudarte.',
    },
    {
      number: 4,
      title: 'Conecta con quien pueda ayudar',
      description:
        'Recibe información, contacta con otras personas y acércate a un final feliz.',
    },
  ];
}
