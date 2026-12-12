import { Component } from '@angular/core';
import { PetCardBadgeComponent } from '../pet-card-badge/pet-card-badge';
import { ButtonComponent } from '../button/button';

@Component({
  selector: 'app-map-alert-notification',
  standalone: true,
  imports: [PetCardBadgeComponent, ButtonComponent],
  templateUrl: './map-alert-notification.html',
  styleUrl: './map-alert-notification.scss',
})
export class MapAlertNotificationComponent {}
