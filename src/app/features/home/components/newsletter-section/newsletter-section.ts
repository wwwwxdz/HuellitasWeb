import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '../../../../shared/components/input/input';
import { ButtonComponent } from '../../../../shared/components/button/button';

@Component({
  selector: 'app-newsletter-section',
  standalone: true,
  imports: [FormsModule, InputComponent, ButtonComponent],
  templateUrl: './newsletter-section.html',
  styleUrl: './newsletter-section.scss',
})
export class NewsletterSectionComponent {
  readonly email = signal<string>('');
  readonly subscribed = signal<boolean>(false);

  onSubmit(): void {
    const value = this.email().trim();
    if (!value) return;
    this.subscribed.set(true);
    this.email.set('');
  }
}
