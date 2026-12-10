import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../../../shared/components/button/button';

export interface NextStepCard {
  id: 'report' | 'adopt' | 'quiz';
  badgeLabel: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaRoute: string;
  imageUrl: string;
  imageAlt: string;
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
      id: 'report',
      badgeLabel: 'Reporte',
      title: '¿Necesitas reportar una mascota?',
      description:
        'Ya sea que hayas perdido, encontrado o quieras dar en adopción a una mascota, puedes publicar su caso aquí.',
      ctaLabel: 'Crear un reporte',
      ctaRoute: '/pets/report',
      imageUrl: '/images/step1.jpg',
      imageAlt: 'Gatitos en caja de cartón',
    },
    {
      id: 'adopt',
      badgeLabel: 'Adopción',
      title: '¿Listo para dar amor? Explora adopciones',
      description:
        'Responde unas breves preguntas y te ayudaremos a encontrar a tu compañero perfecto.',
      ctaLabel: 'Ver Mascotas',
      ctaRoute: '/adoptions',
      imageUrl: '/images/step2.jpg',
      imageAlt: 'Persona sosteniendo un perro en adopción',
    },
    {
      id: 'quiz',
      badgeLabel: 'Quizz',
      title: '¿Aún no sabes qué mascota elegir?',
      description:
        'Responde unas breves preguntas y te ayudaremos a encontrar a tu compañero perfecto.',
      ctaLabel: 'Realizar quizz',
      ctaRoute: '/adoptions',
      imageUrl: '/images/step3.jpg',
      imageAlt: 'Perro y gato juntos',
    },
  ];
}
