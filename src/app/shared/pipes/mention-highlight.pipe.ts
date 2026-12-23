import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MENTIONS_ENABLED } from '../../core/services/mention.service';

@Pipe({
  name: 'mentionHighlight',
  standalone: true
})
export class MentionHighlightPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(value: string | undefined): SafeHtml {
    if (!value) return '';

    // 1. Escapamos primero cualquier carácter HTML para prevenir Stored XSS
    const escaped = this.escapeHtml(value);

    // Si las menciones están ocultas, devolvemos el texto limpio sin resaltado
    if (!MENTIONS_ENABLED) {
      return this.sanitizer.bypassSecurityTrustHtml(escaped.replace(/\u200B/g, ''));
    }

    // 2. Solo resaltamos menciones que tengan el delimitador invisible \u200B
    // Esto garantiza que la mención fue seleccionada del typeahead y no es solo texto aleatorio.
    const mentionRegex = /@([a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_.\s]+?)\u200B/g;

    const formatted = escaped.replace(mentionRegex, (_match, nombre: string) => {
      return `<span class="mention-text">@${nombre}</span>`;
    });

    return this.sanitizer.bypassSecurityTrustHtml(formatted);
  }

  private escapeHtml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
