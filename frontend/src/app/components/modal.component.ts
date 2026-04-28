import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Modal } from '../services/ui.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngFor="let modal of modals" class="modal-overlay" (click)="onFechar.emit(modal.id)">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>{{ modal.titulo }}</h2>
          <button type="button" class="close-btn" (click)="onFechar.emit(modal.id)">✕</button>
        </div>

        <div class="modal-body">
          <p>{{ modal.mensagem }}</p>
        </div>

        <div class="modal-footer">
          <button
            type="button"
            *ngFor="let botao of modal.botoes"
            [class]="botao.tipo || 'secondary'"
            (click)="botao.acao()"
          >
            {{ botao.texto }}
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrl: './modal.component.scss'
})
export class ModalComponent {
  @Input() modals: Modal[] = [];
  @Output() onFechar = new EventEmitter<string>();
}
