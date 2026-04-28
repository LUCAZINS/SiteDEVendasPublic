import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Toast } from '../services/ui.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container">
      <div
        *ngFor="let toast of toasts"
        class="toast"
        [class.sucesso]="toast.tipo === 'sucesso'"
        [class.erro]="toast.tipo === 'erro'"
        [class.aviso]="toast.tipo === 'aviso'"
        [class.info]="toast.tipo === 'info'"
        
      >
        <span class="icon">{{ getIcon(toast.tipo) }}</span>
        <span class="mensagem">{{ toast.mensagem }}</span>
        <button class="close-btn" (click)="onRemover.emit(toast.id)">✕</button>
      </div>
    </div>
  `,
  styleUrl: './toast.component.scss'
})
export class ToastComponent {
  @Input() toasts: Toast[] = [];
  @Output() onRemover = new EventEmitter<string>();

  getIcon(tipo: string): string {
    const icons: { [key: string]: string } = {
      sucesso: '✓',
      erro: '✕',
      aviso: '⚠',
      info: 'ℹ'
    };
    return icons[tipo] || 'ℹ';
  }
}
