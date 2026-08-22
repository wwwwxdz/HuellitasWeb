import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../../../shared/components/button/button';
import { SeparatorComponent } from '../../../../shared/components/separator/separator';

@Component({
  selector: 'app-hero-section',
  standalone: true,
  imports: [RouterLink, ButtonComponent, SeparatorComponent],
  templateUrl: './hero-section.html',
  styleUrl: './hero-section.scss',
})
export class HeroSectionComponent {}
