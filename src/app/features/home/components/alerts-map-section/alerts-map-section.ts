import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MapAlertNotificationComponent } from '../../../../shared/components/map-alert-notification/map-alert-notification';

@Component({
  selector: 'app-alerts-map-section',
  standalone: true,
  imports: [RouterLink, MapAlertNotificationComponent],
  templateUrl: './alerts-map-section.html',
  styleUrl: './alerts-map-section.scss'
})
export class AlertsMapSectionComponent {}
