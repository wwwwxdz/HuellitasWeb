import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '../../../../shared/components/button/button';

@Component({
  selector: 'app-help-huellitas-section',
  standalone: true,
  imports: [CommonModule, RouterLink, ButtonComponent],
  templateUrl: './help-huellitas-section.html',
  styleUrl: './help-huellitas-section.scss',
})
export class HelpHuellitasSectionComponent {}
