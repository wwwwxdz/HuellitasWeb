import { Component, inject } from '@angular/core';
import { ConfigService } from '../../../../core/services/config.service';
import { TopbarComponent } from '../../../../shared/components/topbar/topbar';
import { Navbar } from '../../../../shared/components/navbar/navbar';

@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [TopbarComponent, Navbar],
  templateUrl: './auth-shell.html',
  styleUrl: './auth-shell.scss',
})
export class AuthShellComponent {
  protected readonly configService = inject(ConfigService);
}
