import { Component, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ModalComponent } from '../../../../shared/components/modal/modal';
import { ButtonComponent } from '../../../../shared/components/button/button';

export interface PetTag {
  label: string;
  iconUrl: string;
}

export interface AdoptPet {
  id: string;
  nombre: string;
  edad: string;
  categoria: 'perros' | 'gatos' | 'cachorros';
  ubicacion: string;
  imagen: string;
  hasPeachAccent?: boolean;
  tags: PetTag[];
  descripcion: string;
  contacto: string;
}

@Component({
  selector: 'app-adoption-section',
  standalone: true,
  imports: [RouterLink, ModalComponent, ButtonComponent],
  templateUrl: './adoption-section.html',
  styleUrl: './adoption-section.scss'
})
export class AdoptionSectionComponent {
  activeTab = signal<'todos' | 'perros' | 'gatos' | 'cachorros'>('todos');

  pets = signal<AdoptPet[]>([
    {
      id: 'max',
      nombre: 'Max',
      edad: '2 años',
      categoria: 'perros',
      ubicacion: 'Refugio Central',
      imagen: '/images/adopt/golden.png',
      hasPeachAccent: true,
      tags: [
        { label: 'Juguetón', iconUrl: '/icons/adopt/JuguetonIcon.svg' },
        { label: 'Vacunado', iconUrl: '/icons/adopt/VacunaIcon.svg' },
        { label: 'Ideal Familias', iconUrl: '/icons/adopt/IdealFamiliaIcon.svg' }
      ],
      descripcion: 'Max es un Golden Retriever súper cariñoso, obediente y juguetón. Le encanta compartir momentos al aire libre y sociabilizar con familias y niños.',
      contacto: '987 654 321'
    },
    {
      id: 'luna',
      nombre: 'Luna',
      edad: '4 meses',
      categoria: 'cachorros',
      ubicacion: 'Hogar de Tránsito',
      imagen: '/images/adopt/luna.png',
      hasPeachAccent: false,
      tags: [
        { label: 'Tranquila', iconUrl: '/icons/adopt/TranquilaICon.svg' },
        { label: 'Desparasitada', iconUrl: '/icons/adopt/desparacitadoICon.svg' },
        { label: 'Amigable c/ perros', iconUrl: '/icons/adopt/amigableIcon.svg' }
      ],
      descripcion: 'Luna es una gatita adorable, curiosa y sumamente tranquila. Le fascina jugar con lazos y acurrucarse junto a ti.',
      contacto: '987 654 321'
    },
    {
      id: 'bruno',
      nombre: 'Bruno',
      edad: '8 años',
      categoria: 'perros',
      ubicacion: 'Refugio Norte',
      imagen: '/images/adopt/bruno.png',
      hasPeachAccent: false,
      tags: [
        { label: 'Muy cariñoso', iconUrl: '/icons/adopt/carinosoIcon.svg' },
        { label: 'Castrado', iconUrl: '/icons/adopt/castradoIcon.svg' },
        { label: 'Ideal Depto', iconUrl: '/icons/adopt/idealDepaIcon.svg' }
      ],
      descripcion: 'Bruno es un perrito adulto leal, educado y lleno de amor. Se adapta maravillosamente a departamentos y busca una familia tranquila.',
      contacto: '987 654 321'
    }
  ]);

  filteredPets = computed(() => {
    const tab = this.activeTab();
    if (tab === 'todos') {
      return this.pets();
    }
    return this.pets().filter(pet => pet.categoria === tab);
  });

  setTab(tab: 'todos' | 'perros' | 'gatos' | 'cachorros'): void {
    this.activeTab.set(tab);
  }

  // Modal de Adopción interactivo
  selectedAdoptPet = signal<AdoptPet | null>(null);
  isAdoptModalOpen = signal<boolean>(false);

  openAdoptDetails(pet: AdoptPet): void {
    this.selectedAdoptPet.set(pet);
    this.isAdoptModalOpen.set(true);
  }

  closeAdoptModal(): void {
    this.isAdoptModalOpen.set(false);
    this.selectedAdoptPet.set(null);
  }

  contactOwner(): void {
    if (this.selectedAdoptPet()) {
      alert(`Contactando para la adopción de ${this.selectedAdoptPet()?.nombre} al teléfono ${this.selectedAdoptPet()?.contacto}`);
    }
  }
}
