import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../../../shared/components/button/button';

interface Step {
  number: number;
  title: string;
  description: string;
  illustrationType: 'report' | 'community' | 'match';
}

interface TabContent {
  value: string;
  label: string;
  steps: Step[];
  actionLabel: string;
  actionLink: string;
}

@Component({
  selector: 'app-features-section',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonComponent],
  templateUrl: './features-section.html',
  styleUrl: './features-section.scss',
})
export class FeaturesSectionComponent {
  selectedTab = signal<string>('lost');

  tabContents: TabContent[] = [
    {
      value: 'lost',
      label: 'Perdí mi mascota',
      actionLabel: 'Reportar Mascota',
      actionLink: '/pets/report',
      steps: [
        {
          number: 1,
          title: 'Publica tu reporte',
          description:
            'Completa la información de tu mascota, agrega fotografías y señala el lugar donde fue vista por última vez.',
          illustrationType: 'report',
        },
        {
          number: 2,
          title: 'La comunidad recibe la alerta',
          description:
            'Tu reporte podrá ser visto por personas cercanas, quienes podrán compartir información y ayudarte en la búsqueda.',
          illustrationType: 'community',
        },
        {
          number: 3,
          title: 'Encuentra una coincidencia',
          description:
            'Explora el mapa, recibe alertas y contacta con quienes hayan encontrado una mascota similar.',
          illustrationType: 'match',
        },
      ],
    },
    {
      value: 'found',
      label: 'Encontré una mascota',
      actionLabel: 'Reportar Mascota Encontrada',
      actionLink: '/pets/report',
      steps: [
        {
          number: 1,
          title: 'Registra el hallazgo',
          description:
            'Registra los datos del animal que encontraste, su ubicación y sube fotos claras para que su familia pueda identificarlo.',
          illustrationType: 'report',
        },
        {
          number: 2,
          title: 'Detección automática',
          description:
            'Nuestro sistema compara las características de la mascota encontrada con los reportes de mascotas perdidas activas.',
          illustrationType: 'community',
        },
        {
          number: 3,
          title: 'Conecta con su dueño',
          description:
            'Envía un mensaje directo y seguro al posible dueño a través del chat interno para coordinar el feliz reencuentro.',
          illustrationType: 'match',
        },
      ],
    },
    {
      value: 'adopt',
      label: 'Dar en Adopción',
      actionLabel: 'Dar en Adopción',
      actionLink: '/adoptions',
      steps: [
        {
          number: 1,
          title: 'Crea la publicación',
          description:
            'Sube fotos de la mascota, cuéntanos sobre su personalidad, edad, cuidados especiales y requisitos de adopción.',
          illustrationType: 'report',
        },
        {
          number: 2,
          title: 'Recibe solicitudes',
          description:
            'Los interesados enviarán su formulario de postulación para que puedas evaluar el mejor hogar para la mascota.',
          illustrationType: 'community',
        },
        {
          number: 3,
          title: 'Completa el proceso',
          description:
            'Entrevista a los postulantes, agenda una visita y formaliza la entrega responsable para darle una nueva oportunidad.',
          illustrationType: 'match',
        },
      ],
    },
  ];

  activeTabContent = computed(
    () => this.tabContents.find((t) => t.value === this.selectedTab()) ?? this.tabContents[0],
  );

  selectTab(value: string) {
    this.selectedTab.set(value);
  }
}
