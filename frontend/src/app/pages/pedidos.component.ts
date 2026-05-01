import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiService } from '../services/ui.service';
import { PedidosService } from '../services/pedidos.service';
import { AuthService } from '../services/auth.service';
import { Pedido, StatusPedido } from '../models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pedidos-container">
      <div class="section-header">
        <h1>Pedidos</h1>
        <p class="subtitle">Gerenciar pedidos e aprovar entregas</p>
      </div>

      <!-- Filtros -->
      <div class="card filters">
        <div class="filter-group">
          <button
            *ngFor="let filtro of filtros"
            [class.active]="filtroAtivo === filtro"
            (click)="alterarFiltro(filtro)"
            class="filter-btn"
          >
            {{ filtro === 'Todos' ? 'Todos' : filtro }}
          </button>
        </div>

        <div class="search-box">
          <input
            type="text"
            placeholder="Buscar por número ou cliente..."
            [(ngModel)]="busca"
            (ngModelChange)="atualizarListagem()"
          />
        </div>
      </div>

      <!-- Lista de Pedidos -->
      <div class="pedidos-list">
        <div *ngIf="pedidosFiltrados.length === 0" class="empty-state">
          <p>Nenhum pedido encontrado</p>
        </div>

        <div *ngFor="let pedido of pedidosFiltrados" class="pedido-card">
          <div class="pedido-header">
            <div class="pedido-info">
              <h3>{{ pedido.numero }}</h3>
              <p class="cliente-nome">{{ pedido.clienteNome }}</p>
              <p class="cliente-tel">{{ pedido.clienteTelefone }}</p>
              <p class="cliente-tel" *ngIf="pedido.clienteEmail">{{ pedido.clienteEmail }}</p>
            </div>

            <div class="pedido-meta">
              <span class="tipo-entrega" [class]="pedido.tipoEntrega | lowercase">
                {{ pedido.tipoEntrega }}
              </span>
              <span class="status-badge" [class]="pedido.status | lowercase">
                {{ pedido.status }}
              </span>
            </div>

            <div class="pedido-valor">
              <p class="valor">R$ {{ pedido.total | number: '1.2-2' }}</p>
              <p class="pagamento" [class]="pedido.statusPagamento | lowercase">
                {{ pedido.statusPagamento }}
              </p>
            </div>
          </div>

          <div class="pedido-itens">
            <div *ngFor="let item of pedido.itens" class="item">
              <span class="qty">{{ item.quantidade }}x</span>
              <span class="nome">{{ item.produtoNome }} <small *ngIf="item.tamanhoNome">({{ item.tamanhoNome }})</small></span>
              <span class="preco">R$ {{ item.preco * item.quantidade | number: '1.2-2' }}</span>
            </div>
            <div *ngIf="pedido.taxaEntrega > 0" class="taxa">
              Taxa Entrega: <strong>R$ {{ pedido.taxaEntrega | number: '1.2-2' }}</strong>
            </div>
          </div>

          <div *ngIf="pedido.observacoes" class="observacoes">
            <strong>Obs.:</strong> {{ pedido.observacoes }}
          </div>

          <div *ngIf="pedido.enderecoEntrega" class="endereco">
            <strong>Endereço:</strong> {{ pedido.enderecoEntrega }}
          </div>

          <div *ngIf="pedido.tipoEntrega === 'Delivery'" class="delivery-info">
            <div>
              <span>Cliente</span>
              <strong>{{ pedido.clienteNome }}</strong>
            </div>
            <div>
              <span>Contato</span>
              <strong>{{ pedido.clienteTelefone || pedido.clienteEmail || 'Nao informado' }}</strong>
            </div>
            <div class="wide">
              <span>Entrega</span>
              <strong>{{ pedido.enderecoEntrega || 'Endereco nao informado' }}</strong>
            </div>
          </div>

          <div class="ajustes-pedido" *ngIf="pedido.status === 'Aguardando' || pedido.status === 'Pendente'">
            <label>
              Taxa de entrega cobrada
              <input type="number" min="0" step="0.01" [(ngModel)]="pedido.taxaEntrega" />
            </label>
            <label>
              Tempo de espera (min)
              <input type="number" min="0" [(ngModel)]="pedido.estimadoEmMinutos" />
            </label>
          </div>

          <!-- Ações -->
          <div class="acoes">
            <button
              *ngIf="pedido.status === 'Aguardando'"
              class="btn primary"
              (click)="aceitarPedido(pedido)"
            >
              ✓ Aceitar
            </button>
            <button
              *ngIf="pedido.status === 'Aguardando'"
              class="btn danger"
              (click)="recusarPedido(pedido)"
            >
              ✕ Recusar
            </button>

            <select
              *ngIf="pedido.status !== 'Aguardando' && pedido.status !== 'Finalizado' && pedido.status !== 'Cancelado'"
              [ngModel]="pedido.status"
              (ngModelChange)="mudarStatusPedido(pedido, $event)"
              class="status-select"
            >
              <option>Pendente</option>
              <option>Preparo</option>
              <option>Pronto</option>
              <option *ngIf="pedido.tipoEntrega === 'Delivery'">Saiu</option>
              <option>Finalizado</option>
              <option>Cancelado</option>
            </select>

            <button class="btn secondary" (click)="verDetalhes(pedido)">
              Detalhes
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrl: './pedidos.component.scss'
})
export class PedidosComponent implements OnInit, OnDestroy {
  private readonly ui = inject(UiService);
  private readonly pedidosService = inject(PedidosService);
  private readonly auth = inject(AuthService);
  private destroy$ = new Subject<void>();
  private pollingTimer: ReturnType<typeof setInterval> | null = null;
  private readonly atualizarAoFocar = () => this.carregarPedidos();

  filtros: (StatusPedido | 'Todos')[] = [
    'Todos',
    'Aguardando',
    'Pendente',
    'Preparo',
    'Pronto',
    'Saiu',
    'Finalizado',
    'Cancelado',
    'Recusado'
  ];

  pedidos: Pedido[] = [];
  pedidosFiltrados: Pedido[] = [];
  filtroAtivo: StatusPedido | 'Todos' = 'Todos';
  busca = '';

  ngOnInit(): void {
    this.pedidosService.getPedidos$().pipe(takeUntil(this.destroy$)).subscribe(pedidos => {
      this.pedidos = pedidos;
      this.atualizarListagem();
    });

    this.carregarPedidos();
    this.pollingTimer = setInterval(() => this.carregarPedidos(), 3000);
    window.addEventListener('focus', this.atualizarAoFocar);
  }

  ngOnDestroy(): void {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
    }
    window.removeEventListener('focus', this.atualizarAoFocar);
    this.destroy$.next();
    this.destroy$.complete();
  }

  alterarFiltro(filtro: StatusPedido | 'Todos'): void {
    this.filtroAtivo = filtro;
    this.atualizarListagem();
  }

  atualizarListagem(): void {
    let filtrados = this.pedidos;

    if (this.filtroAtivo !== 'Todos') {
      filtrados = filtrados.filter(p => p.status === this.filtroAtivo);
    }

    if (this.busca) {
      const busca = this.busca.toLowerCase();
      filtrados = filtrados.filter(
        p => p.numero.toLowerCase().includes(busca) || p.clienteNome.toLowerCase().includes(busca)
      );
    }

    this.pedidosFiltrados = filtrados;
  }

  async aceitarPedido(pedido: Pedido): Promise<void> {
    try {
      await this.pedidosService.atualizarAjustesPedido(pedido);
      this.ui.mostrarToast(`Pedido ${pedido.numero} aceito!`, 'sucesso');
    } catch (error) {
      this.ui.mostrarToast('Erro ao aceitar pedido', 'erro');
    }
  }

  async recusarPedido(pedido: Pedido): Promise<void> {
    const confirmado = await this.ui.confirmar(
      'Recusar Pedido',
      `Tem certeza que deseja recusar o pedido ${pedido.numero}?`
    );

    if (confirmado) {
      try {
        const motivo = window.prompt('Informe o motivo da recusa para o cliente:') ?? '';
        await this.pedidosService.recusarPedido(pedido.id, motivo);
        this.ui.mostrarToast(`Pedido ${pedido.numero} recusado`, 'aviso');
      } catch (error) {
        this.ui.mostrarToast('Erro ao recusar pedido', 'erro');
      }
    }
  }

  async mudarStatusPedido(pedido: Pedido, novoStatus: StatusPedido): Promise<void> {
    try {
      await this.pedidosService.atualizarStatus(pedido.id, novoStatus);
      this.ui.mostrarToast(`Status atualizado para ${novoStatus}`, 'sucesso');
    } catch (error) {
      this.ui.mostrarToast('Erro ao atualizar status', 'erro');
    }
  }

  verDetalhes(pedido: Pedido): void {
    this.pedidosService.selecionarPedido(pedido);
    // TODO: abrir modal ou navegar para página de detalhes
  }

  private carregarPedidos(): void {
    const estabelecimentoId = this.auth.getSessao()?.estabelecimentoId ?? 0;
    if (estabelecimentoId > 0) {
      void this.pedidosService.carregarPedidos(estabelecimentoId);
    }
  }
}
