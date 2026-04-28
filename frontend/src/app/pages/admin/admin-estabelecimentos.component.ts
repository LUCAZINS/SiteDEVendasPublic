import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';
import { EstabelecimentoAdmin } from '../../models';
import { UiService } from '../../services/ui.service';

@Component({
  selector: 'app-admin-estabelecimentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-estabelecimentos">
      <div class="header">
        <h1>Gerenciar Estabelecimentos</h1>
        <button class="btn primary" (click)="carregarEstabelecimentos()">
          🔄 Atualizar
        </button>
      </div>

      <div class="filters">
        <select [(ngModel)]="filtroStatus" (change)="filtrarEstabelecimentos()">
          <option value="">Todos os Status</option>
          <option value="Pendente">Pendente</option>
          <option value="Aprovado">Aprovado</option>
          <option value="Bloqueado">Bloqueado</option>
          <option value="Suspenso">Suspenso</option>
          <option value="Inativo">Inativo</option>
        </select>
      </div>

      <div class="table-container">
        <table class="estabelecimentos-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Responsável</th>
              <th>E-mail</th>
              <th>Telefone</th>
              <th>Cidade</th>
              <th>Data Cadastro</th>
              <th>Plano</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let est of estabelecimentos">
              <td>{{ est.nome }}</td>
              <td>{{ est.responsavelNome }}</td>
              <td>{{ est.responsavelEmail }}</td>
              <td>{{ est.telefone }}</td>
              <td>{{ est.cidade }}</td>
              <td>{{ est.dataCadastro | date:'dd/MM/yyyy' }}</td>
              <td>{{ est.plano }}</td>
              <td>
                <span class="status-badge" [class]="'status-' + est.status.toLowerCase()">
                  {{ est.status }}
                </span>
              </td>
              <td class="actions">
                <button class="btn small primary" (click)="alterarStatus(est, 'Aprovado')" *ngIf="est.status !== 'Aprovado'">
                  ✅ Aprovar
                </button>
                <button class="btn small danger" (click)="alterarStatus(est, 'Bloqueado')" *ngIf="est.status !== 'Bloqueado'">
                  🚫 Bloquear
                </button>
                <button class="btn small secondary" (click)="verDetalhes(est)">
                  👁️ Ver
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styleUrl: './admin-estabelecimentos.component.scss'
})
export class AdminEstabelecimentosComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly admin = inject(AdminService);
  private readonly ui = inject(UiService);
  private destroy$ = new Subject<void>();

  estabelecimentos: EstabelecimentoAdmin[] = [];
  filtroStatus = '';

  ngOnInit(): void {
    this.auth.getSessao$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(sessao => {
        if (sessao?.email) {
          this.admin.carregarEstabelecimentos(sessao.email);
        }
      });

    this.admin.getEstabelecimentos$().pipe(takeUntil(this.destroy$)).subscribe(estabelecimentos => {
      this.estabelecimentos = estabelecimentos;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  async carregarEstabelecimentos(): Promise<void> {
    const sessao = this.auth.getSessao();
    if (sessao?.email) {
      try {
        await this.admin.carregarEstabelecimentos(sessao.email);
      } catch (error) {
        this.ui.mostrarToast('Erro ao carregar estabelecimentos', 'erro');
      }
    }
  }

  filtrarEstabelecimentos(): void {
    // TODO: implementar filtro no backend ou filtrar localmente
    this.carregarEstabelecimentos();
  }

  async alterarStatus(estabelecimento: EstabelecimentoAdmin, novoStatus: string): Promise<void> {
    const sessao = this.auth.getSessao();
    if (!sessao?.email) return;

    try {
      await this.admin.alterarStatus(estabelecimento.id, novoStatus, sessao.email);
      await this.carregarEstabelecimentos();
    } catch (error) {
      this.ui.mostrarToast('Erro ao alterar status', 'erro');
    }
  }

  verDetalhes(estabelecimento: EstabelecimentoAdmin): void {
    this.ui.mostrarToast(`Detalhes de ${estabelecimento.nome} - Em desenvolvimento`, 'info');
  }
}
