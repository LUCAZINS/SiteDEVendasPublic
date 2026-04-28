import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface MenuItem {
  label: string;
  icon: string;
  rota: string;
  badge?: number;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside [class.collapsed]="collapsed" class="sidebar">
      <div class="sidebar-header">
        <button class="toggle-btn" (click)="onToggle.emit()">
          ☰
        </button>
        <span class="logo" *ngIf="!collapsed">Quiosque</span>
      </div>

      <nav class="sidebar-nav">
        <a
          *ngFor="let item of menu"
          [routerLink]="montarRota(item.rota)"
          routerLinkActive="active"
          [routerLinkActiveOptions]="{ exact: true }"
          class="nav-item"
          [title]="item.label"
        >
          <span class="icon">{{ item.icon }}</span>
          <span class="label" *ngIf="!collapsed">{{ item.label }}</span>
          <span class="badge" *ngIf="item.badge && !collapsed">{{ item.badge }}</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <button class="logout-btn" *ngIf="!collapsed" (click)="onLogout.emit()">
          Sair
        </button>
      </div>
    </aside>
  `,
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Input() rotaBase = '';
  @Output() onToggle = new EventEmitter<void>();
  @Output() onLogout = new EventEmitter<void>();

  menu: MenuItem[] = [
    { label: 'Dashboard', icon: '📊', rota: '/dashboard' },
    { label: 'Pedidos', icon: '📋', rota: '/pedidos', badge: 1 },
    { label: 'Produtos', icon: '🍔', rota: '/produtos' },
    { label: 'Categorias', icon: '📑', rota: '/categorias' },
    { label: 'Clientes', icon: '👥', rota: '/clientes' },
    { label: 'Perfis', icon: '👤', rota: '/perfis' },
    { label: 'Financeiro', icon: '💰', rota: '/financeiro' },
    { label: 'Relatórios', icon: '📈', rota: '/relatorios' },
    { label: 'Pagamentos', icon: '💳', rota: '/pagamentos' },
    { label: 'Notas Fiscais', icon: '📄', rota: '/notas-fiscais' },
    { label: 'Configurações', icon: '⚙️', rota: '/configuracoes' }
  ];

  montarRota(rota: string): string {
    if (!this.rotaBase) {
      return rota;
    }

    return `${this.rotaBase}${rota}`;
  }
}
