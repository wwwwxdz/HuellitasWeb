import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

export interface FeatureStep {
  number: number;
  title: string;
  description: string;
}

@Component({
  selector: 'app-features-section',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './features-section.html',
  styleUrl: './features-section.scss',
})
export class FeaturesSectionComponent {
  readonly steps: FeatureStep[] = [
    {
      number: 1,
      title: 'Publica tu reporte',
      description:
        'Completa la información de tu mascota, agrega fotografías y señala el lugar donde fue vista por última vez.',
    },
    {
      number: 1,
      title: 'Publica tu reporte',
      description:
        'Completa la información de tu mascota, agrega fotografías y señala el lugar donde fue vista por última vez.',
    },
    {
      number: 1,
      title: 'Publica tu reporte',
      description:
        'Completa la información de tu mascota, agrega fotografías y señala el lugar donde fue vista por última vez.',
    },
  ];
}
