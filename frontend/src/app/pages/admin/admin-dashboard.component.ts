import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';
import { AdminDashboard } from '../../models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-dashboard">
      <div class="header">
        <h1>Dashboard Administrativo</h1>
        <p>Bem-vindo, {{ sessao?.nome }}!</p>
      </div>

      <div class="stats-grid" *ngIf="dashboard">
        <div class="stat-card">
          <div class="stat-icon">🏪</div>
          <div class="stat-info">
            <h3>{{ dashboard.totalEstabelecimentos }}</h3>
            <p>Total de Estabelecimentos</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">✅</div>
          <div class="stat-info">
            <h3>{{ dashboard.ativos }}</h3>
            <p>Ativos</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">⏳</div>
          <div class="stat-info">
            <h3>{{ dashboard.pendentes }}</h3>
            <p>Pendentes</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🚫</div>
          <div class="stat-info">
            <h3>{{ dashboard.bloqueados }}</h3>
            <p>Bloqueados</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-info">
            <h3>R$ {{ dashboard.receitaMensal.toFixed(2) }}</h3>
            <p>Receita Mensal</p>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📋</div>
          <div class="stat-info">
            <h3>{{ dashboard.totalPedidos }}</h3>
            <p>Total de Pedidos</p>
          </div>
        </div>
      </div>

      <div class="actions">
        <button class="btn primary" routerLink="/admin/estabelecimentos">
          📋 Gerenciar Estabelecimentos
        </button>
      </div>
    </div>
  `,
  styleUrl: './admin-dashboard.component.scss'
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly admin = inject(AdminService);
  private destroy$ = new Subject<void>();

  sessao: any = null;
  dashboard: AdminDashboard | null = null;

  ngOnInit(): void {
    this.auth.getSessao$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(sessao => {
        this.sessao = sessao;
        if (sessao?.email) {
          this.admin.carregarDashboard(sessao.email);
        }
      });

    this.admin.getDashboard$().pipe(takeUntil(this.destroy$)).subscribe(dashboard => {
      this.dashboard = dashboard;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
