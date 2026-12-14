import { Component, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Navbar } from '../../shared/components/navbar/navbar';
import { ButtonComponent } from '../../shared/components/button/button';
import { AvatarComponent } from '../../shared/components/avatar/avatar';
import { PetCardBadgeComponent } from '../../shared/components/pet-card-badge/pet-card-badge';
import { ModalComponent } from '../../shared/components/modal/modal';
import { InputComponent } from '../../shared/components/input/input';
import { ToastService } from '../../core/services/toast.service';

export interface CollectionItem {
  id: string;
  name: string;
  visibility: string;
  coverUrl?: string;
}

export interface SavedPetEntry {
  id: string;
  reportId: string;
  title: string;
  category: string;
  authorName: string;
  authorAvatar?: string;
  imageUrl: string;
  status: number;
  collectionIds: string[];
  savedAt: string;
}

@Component({
  selector: 'app-collections',
  standalone: true,
  imports: [
    RouterLink,
    FormsModule,
    Navbar,
    ButtonComponent,
    AvatarComponent,
    PetCardBadgeComponent,
    ModalComponent,
    InputComponent,
  ],
  templateUrl: './collections.html',
  styleUrl: './collections.scss',
})
export class CollectionsComponent {
  private readonly toast = inject(ToastService);

  readonly collections = signal<CollectionItem[]>([
    { id: 'fav', name: 'Favoritos', visibility: 'Solo yo', coverUrl: '/images/lost-luna.png' },
    { id: 'later', name: 'Para más tarde', visibility: 'Solo yo' },
    { id: 'adopt', name: 'Adopciones', visibility: 'Solo yo', coverUrl: '/images/pet-cat.png' },
  ]);

  readonly savedItems = signal<SavedPetEntry[]>([
    {
      id: 'sv-1',
      reportId: 'demo-4',
      title: 'Luna - Gatita vista cerca de Av. Argentina',
      category: 'Gato',
      authorName: 'Juan Pérez',
      authorAvatar: '/images/avatar-maria.png',
      imageUrl: '/images/lost-luna.png',
      status: 2,
      collectionIds: ['fav'],
      savedAt: 'Hoy',
    },
    {
      id: 'sv-2',
      reportId: 'demo-5',
      title: 'Rocky - Perro encontrado en Buenos Aires',
      category: 'Perro',
      authorName: 'Carlos Soto',
      authorAvatar: '/images/avatar-carlos.png',
      imageUrl: '/images/lost-rocky.png',
      status: 1,
      collectionIds: ['later'],
      savedAt: 'Ayer',
    },
    {
      id: 'sv-3',
      reportId: 'demo-6',
      title: 'Mía - Siamés en búsqueda de su familia',
      category: 'Gato',
      authorName: 'Lucía Gómez',
      authorAvatar: '/images/avatar-lucia.png',
      imageUrl: '/images/lost-mia.png',
      status: 2,
      collectionIds: ['fav'],
      savedAt: 'Hace 2 días',
    },
    {
      id: 'sv-4',
      reportId: 'adopt-1',
      title: 'Genaro - En adopción responsable',
      category: 'Gato',
      authorName: 'Refugio Huellitas',
      authorAvatar: '/images/avatar-maria.png',
      imageUrl: '/images/pet-cat.png',
      status: 5,
      collectionIds: ['adopt'],
      savedAt: 'Hace 3 días',
    },
  ]);

  readonly activeCollectionId = signal<string>('all');
  readonly showCreateModal = signal<boolean>(false);
  readonly newCollectionName = signal<string>('');
  readonly activeAssignItem = signal<SavedPetEntry | null>(null);
  readonly showAssignModal = signal<boolean>(false);

  readonly activeTitle = computed<string>(() => {
    const activeId = this.activeCollectionId();
    if (activeId === 'all') return 'Todos';
    return this.collections().find((c) => c.id === activeId)?.name ?? 'Todos';
  });

  readonly displayedItems = computed<SavedPetEntry[]>(() => {
    const activeId = this.activeCollectionId();
    const list = this.savedItems();
    if (activeId === 'all') return list;
    return list.filter((item) => item.collectionIds.includes(activeId));
  });

  selectCollection(id: string): void {
    this.activeCollectionId.set(id);
  }

  getCollectionNames(item: SavedPetEntry): string {
    if (!item.collectionIds.length) return '';
    return this.collections()
      .filter((c) => item.collectionIds.includes(c.id))
      .map((c) => c.name)
      .join(', ');
  }

  getCollectionCount(collectionId: string): number {
    return this.savedItems().filter((item) => item.collectionIds.includes(collectionId)).length;
  }

  openCreateModal(): void {
    this.newCollectionName.set('');
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  createCollection(): void {
    const name = this.newCollectionName().trim();
    if (!name) return;

    const newCol: CollectionItem = {
      id: `col-${Date.now()}`,
      name,
      visibility: 'Solo yo',
    };

    this.collections.update((list) => [...list, newCol]);
    this.activeCollectionId.set(newCol.id);
    this.showCreateModal.set(false);
    this.newCollectionName.set('');
    this.toast.success(`Colección "${name}" creada`);
  }

  openAssignModal(item: SavedPetEntry): void {
    this.activeAssignItem.set(item);
    this.showAssignModal.set(true);
  }

  closeAssignModal(): void {
    this.showAssignModal.set(false);
    this.activeAssignItem.set(null);
  }

  toggleItemInCollection(collectionId: string): void {
    const target = this.activeAssignItem();
    if (!target) return;

    this.savedItems.update((items) =>
      items.map((item) => {
        if (item.id !== target.id) return item;
        const exists = item.collectionIds.includes(collectionId);
        const collectionIds = exists
          ? item.collectionIds.filter((id) => id !== collectionId)
          : [...item.collectionIds, collectionId];
        const updated = { ...item, collectionIds };
        this.activeAssignItem.set(updated);
        return updated;
      })
    );
  }

  isItemInCollection(collectionId: string): boolean {
    return this.activeAssignItem()?.collectionIds.includes(collectionId) ?? false;
  }

  removeItem(itemId: string): void {
    this.savedItems.update((items) => items.filter((item) => item.id !== itemId));
    this.toast.info('Elemento quitado de guardados');
  }

  async shareItem(item: SavedPetEntry): Promise<void> {
    const url = `${window.location.origin}/pets/reports/detail/${item.reportId}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(url);
      this.toast.success('Enlace copiado al portapapeles');
    }
  }
}
