import { Component } from '@angular/core';
import { ButtonComponent } from '../../../../shared/components/button/button';
import { PetCardBadgeComponent } from '../../../../shared/components/pet-card-badge/pet-card-badge';
import { DragScrollDirective } from '../../../../shared/directives/drag-scroll.directive';

export interface BlogArticle {
  id: number;
  category: string;
  image: string;
  date: string;
  readTime: string;
  title: string;
}

@Component({
  selector: 'app-blog-section',
  standalone: true,
  imports: [ButtonComponent, PetCardBadgeComponent, DragScrollDirective],
  templateUrl: './blog-section.html',
  styleUrl: './blog-section.scss',
})
export class BlogSectionComponent {
  readonly articles: BlogArticle[] = [
    {
      id: 1,
      category: 'Cuidado animal',
      image: '/images/blogImg.webp',
      date: '8 de diciembre, 2026',
      readTime: '5 min',
      title: '¿Encontraste un gatito en la calle? Esto es lo que debes hacer',
    },
    {
      id: 2,
      category: 'Cuidado animal',
      image: '/images/blogImg.webp',
      date: '8 de diciembre, 2026',
      readTime: '5 min',
      title: '¿Encontraste un gatito en la calle? Esto es lo que debes hacer',
    },
    {
      id: 3,
      category: 'Cuidado animal',
      image: '/images/blogImg.webp',
      date: '8 de diciembre, 2026',
      readTime: '5 min',
      title: '¿Encontraste un gatito en la calle? Esto es lo que debes hacer',
    },
    {
      id: 4,
      category: 'Cuidado animal',
      image: '/images/blogImg.webp',
      date: '8 de diciembre, 2026',
      readTime: '5 min',
      title: '¿Encontraste un gatito en la calle? Esto es lo que debes hacer',
    },
  ];
}
