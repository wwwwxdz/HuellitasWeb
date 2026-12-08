import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../../../shared/components/button/button';

export interface NextStepCard {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaRoute: string;
  imageUrl: string;
  imageAlt: string;
  hasDecoPaws?: boolean;
}

@Component({
  selector: 'app-next-steps-section',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonComponent],
  templateUrl: './next-steps-section.html',
  styleUrl: './next-steps-section.scss',
})
export class NextStepsSectionComponent {
  readonly cards: NextStepCard[] = [
    {
      id: 'quiz',
      title: '¿Aún no sabes qué mascota elegir?',
      description:
        'Responde unas breves preguntas y te ayudaremos a encontrar a tu compañero perfecto.',
      ctaLabel: 'Realizar quizz',
      ctaRoute: '/adoptions',
      imageUrl: '/images/step1.jpg',
      imageAlt: 'Perro y gato juntos',
    },
    {
      id: 'report',
      title: '¿Perdiste o encontraste una mascota?',
      description:
        'Sube un reporte rápidamente para que podamos ayudarte a que vuelva a casa',
      ctaLabel: 'Crear un reporte',
      ctaRoute: '/pets/report',
      imageUrl: '/images/step2.jpg',
      imageAlt: 'Cachorro junto a cartel de mascota perdida',
      hasDecoPaws: true,
    },
    {
      id: 'adopt',
      title: '¿Listo para dar amor? Explora adopciones',
      description:
        'Responde unas breves preguntas y te ayudaremos a encontrar a tu compañero perfecto.',
      ctaLabel: 'Ver Mascotas',
      ctaRoute: '/adoptions',
      imageUrl: '/images/step3.jpg',
      imageAlt: 'Persona sosteniendo gatitos en adopción',
      hasDecoPaws: true,
    },
  ];
}
