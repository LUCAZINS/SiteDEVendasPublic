import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';
import { AdminDashboard } from '../../models';

@Component({
  selector: 'app-dev-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dev-dashboard">
      <section class="hero-card">
        <div>
          <p class="eyebrow">Painel DEV</p>
          <h1>Supervisão central do sistema</h1>
          <p>Área separada da interface do estabelecimento para validação, suporte e aprovações.</p>
        </div>

        <div class="hero-actions">
          <button type="button" routerLink="/dev/estabelecimentos">Gerenciar estabelecimentos</button>
          <button type="button" routerLink="/admin/estabelecimentos">Abrir visão legado</button>
        </div>
      </section>

      <section class="stats-grid" *ngIf="dashboard">
        <article class="stat-card">
          <span class="stat-label">Total</span>
          <strong>{{ dashboard.totalEstabelecimentos }}</strong>
        </article>
        <article class="stat-card success">
          <span class="stat-label">Aprovados</span>
          <strong>{{ dashboard.ativos }}</strong>
        </article>
        <article class="stat-card warning">
          <span class="stat-label">Pendentes</span>
          <strong>{{ dashboard.pendentes }}</strong>
        </article>
        <article class="stat-card danger">
          <span class="stat-label">Bloqueados</span>
          <strong>{{ dashboard.bloqueados }}</strong>
        </article>
      </section>

      <section class="actions-card">
        <h2>Ações rápidas</h2>
        <div class="actions-grid">
          <button type="button" routerLink="/dev/estabelecimentos">Aprovar cadastros</button>
          <button type="button" routerLink="/admin/dashboard">Ir ao painel legado</button>
        </div>
      </section>
    </div>
  `,
  styleUrl: './dev-dashboard.component.scss'
})
export class DevDashboardComponent implements OnInit, OnDestroy {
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