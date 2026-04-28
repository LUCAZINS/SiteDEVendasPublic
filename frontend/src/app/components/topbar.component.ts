import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoginResponse, StatusLoja } from '../models';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="topbar">
      <div class="topbar-left">
        <h1 class="store-name">{{ estabelecimento?.nome || 'Loja' }}</h1>
        <div class="status-badge" [class.aberto]="statusLoja === 'Aberto'" [class.fechado]="statusLoja !== 'Aberto'">
          <span class="status-dot"></span>
          {{ statusLoja === 'Aberto' ? '🟢 Aberto' : statusLoja === 'Pausado' ? '🟡 Pausado' : '🔴 Fechado' }}
        </div>
      </div>

      <div class="topbar-center">
        <div class="time">{{ horaAtual }}</div>
      </div>

      <div class="topbar-right">
        <button class="icon-btn" (click)="onNotificacoes.emit()" [class.has-notif]="notificacoes > 0">
          🔔
          <span class="notif-count" *ngIf="notificacoes > 0">{{ notificacoes }}</span>
        </button>

        <button class="icon-btn" (click)="onTema.emit()">
          {{ tema === 'light' ? '🌙' : '☀️' }}
        </button>

        <div class="profile">
          <div class="profile-avatar">{{ usuarioNome.charAt(0).toUpperCase() }}</div>
          <div class="profile-info">
            <p class="profile-name">{{ usuarioNome }}</p>
            <p class="profile-email">{{ usuarioEmail }}</p>
          </div>
        </div>
      </div>
    </header>
  `,
  styleUrl: './topbar.component.scss'
})
export class TopbarComponent {
  @Input() estabelecimento: any;
  @Input() sessao: LoginResponse | null = null;
  @Input() statusLoja: StatusLoja = 'Fechado';
  @Input() tema: 'light' | 'dark' = 'light';
  @Input() notificacoes = 0;

  @Output() onNotificacoes = new EventEmitter<void>();
  @Output() onTema = new EventEmitter<void>();

  horaAtual = '';

  get usuarioNome(): string {
    return this.sessao?.nome || 'Usuário';
  }

  get usuarioEmail(): string {
    return this.sessao?.email || '';
  }

  constructor() {
    this.atualizarHora();
    setInterval(() => this.atualizarHora(), 1000);
  }

  private atualizarHora(): void {
    const agora = new Date();
    this.horaAtual = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
}
