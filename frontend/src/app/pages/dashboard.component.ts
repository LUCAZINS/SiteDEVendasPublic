import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UiService } from '../services/ui.service';
import { EstabelecimentoService } from '../services/estabelecimento.service';
import { AuthService } from '../services/auth.service';
import { DashboardService, ClientesService } from '../services/produtos.service';
import { PedidosService } from '../services/pedidos.service';
import { ConfiguracaoLoja, DashboardMetricas, VendasPorPeriodo, ProdutoMaisVendido, Pedido, StatusLoja } from '../models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="dashboard-container">
      <!-- Header com Operações -->
      <section class="operacional">
        <div class="card operacional-card">
          <div class="header-operacional">
            <div>
              <h2>Gestão do Expediente</h2>
              <p>Controle o horário de funcionamento da sua loja</p>
            </div>
            <div class="status-indicator" [class]="statusLoja | lowercase">
              {{ statusLoja === 'Aberto' ? '🟢' : '🔴' }}
              {{ statusLoja }}
            </div>
          </div>

          <div class="operacional-buttons">
            <button class="btn primary" *ngIf="statusLoja !== 'Aberto'" (click)="abrirExpediente()">
              🔓 Abrir Expediente
            </button>
            <button class="btn danger" *ngIf="statusLoja === 'Aberto'" (click)="encerrarExpediente()">
              🔒 Encerrar Expediente
            </button>
            <button class="btn secondary" *ngIf="statusLoja === 'Aberto'" (click)="pausarLoja()">
              ⏸️ Pausar Temporariamente
            </button>
            <button class="btn secondary" *ngIf="statusLoja === 'Pausado'" (click)="reabrirLoja()">
              ▶️ Reabrir Loja
            </button>
          </div>

          <div class="time-info">
            <p>Horário atual: <strong>{{ horaAtual }}</strong></p>
            <p *ngIf="statusLoja === 'Aberto' && proximoFechamento">Próximo fechamento: <strong>{{ proximoFechamento }}</strong></p>
          </div>
        </div>
      </section>

      <!-- Clientes Cadastrados -->
      <section class="clients" *ngIf="clientesCadastrados.length > 0">
        <div class="card clients-card">
          <div class="section-header">
            <div>
              <h3>Clientes Cadastrados</h3>
              <p>Últimos registros vinculados ao estabelecimento</p>
            </div>
            <a [routerLink]="['/', estabelecimentoId, 'PainelEstabelecimento', 'clientes']" class="link-more">Ver todos →</a>
          </div>

          <div class="table-scroll">
            <table class="clients-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Email</th>
                  <th>Telefone</th>
                  <th>Cidade</th>
                  <th>Observação</th>
                  <th>Total Gasto</th>
                  <th>Pedidos</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let c of clientesCadastrados">
                  <td>{{ c.nome || 'Cliente anônimo' }}</td>
                  <td>{{ c.email || '-' }}</td>
                  <td>{{ c.telefone || '-' }}</td>
                  <td>{{ c.cidade || '-' }}</td>
                  <td>{{ c.observacao || '-' }}</td>
                  <td>R$ {{ c.totalGasto | number: '1.2-2' }}</td>
                  <td>{{ c.pedidosRealizados }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- KPIs Principais -->
      <section class="kpis" *ngIf="metricas">
        <div class="kpi-card">
          <div class="kpi-icon">💰</div>
          <div class="kpi-content">
            <p class="kpi-label">Vendas Hoje</p>
            <h3 class="kpi-value">R$ {{ metricas.vendasDia | number: '1.2-2' }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">📋</div>
          <div class="kpi-content">
            <p class="kpi-label">Pedidos Hoje</p>
            <h3 class="kpi-value">{{ metricas.pedidosHoje }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">⏳</div>
          <div class="kpi-content">
            <p class="kpi-label">Pendentes</p>
            <h3 class="kpi-value">{{ metricas.pedidosPendentes }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">⏸️</div>
          <div class="kpi-content">
            <p class="kpi-label">Aguardando Aprovação</p>
            <h3 class="kpi-value">{{ metricas.pedidosAguardandoAprovacao }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">📊</div>
          <div class="kpi-content">
            <p class="kpi-label">Ticket Médio</p>
            <h3 class="kpi-value">R$ {{ metricas.ticketMedio | number: '1.2-2' }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">🛍️</div>
          <div class="kpi-content">
            <p class="kpi-label">Produtos Vendidos</p>
            <h3 class="kpi-value">{{ metricas.produtosVendidos }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">👥</div>
          <div class="kpi-content">
            <p class="kpi-label">Clientes Novos</p>
            <h3 class="kpi-value">{{ metricas.clientesNovos }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">📈</div>
          <div class="kpi-content">
            <p class="kpi-label">Faturamento Mês</p>
            <h3 class="kpi-value">R$ {{ metricas.faturamentoMensal | number: '1.2-2' }}</h3>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon">💹</div>
          <div class="kpi-content">
            <p class="kpi-label">Lucro Estimado</p>
            <h3 class="kpi-value">R$ {{ metricas.lucroEstimado | number: '1.2-2' }}</h3>
          </div>
        </div>
      </section>

      <!-- Gráficos -->
      <section class="charts">
        <div class="card chart-card">
          <h3>Vendas por Dia (Últimos 7 dias)</h3>
          <div class="simple-chart">
            <div *ngFor="let venda of vendasPorPeriodo" class="bar-item" [title]="formatarMoeda(venda.valor)">
              <div class="bar" [style.height.%]="alturaBarraVendas(venda.valor)"></div>
              <span class="label">{{ venda.data | slice: 5 }}</span>
              <span class="value">R$ {{ venda.valor | number: '1.2-2' }}</span>
            </div>
          </div>
        </div>

        <div class="card chart-card">
          <h3>Produtos Mais Vendidos</h3>
          <div class="empty-chart" *ngIf="produtosMaisVendidos.length === 0">
            Nenhum produto vendido no período.
          </div>
          <div class="products-chart" *ngIf="produtosMaisVendidos.length > 0">
            <div *ngFor="let produto of produtosMaisVendidos" class="product-item">
              <div class="product-info">
                <p class="product-name">{{ produto.nome }}</p>
                <p class="product-qty">{{ produto.quantidade }} unidades</p>
                <div class="product-progress">
                  <span [style.width.%]="larguraProdutoMaisVendido(produto.quantidade)"></span>
                </div>
              </div>
              <p class="product-value">R$ {{ produto.valor | number: '1.2-2' }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Últimos Pedidos -->
      <section class="recent-orders" *ngIf="pedidosRecentes.length > 0">
        <div class="card">
          <div class="section-header">
            <h3>Últimos Pedidos</h3>
            <a href="/pedidos" class="link-more">Ver todos →</a>
          </div>

          <table class="orders-table">
            <thead>
              <tr>
                <th>Número</th>
                <th>Cliente</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Tipo</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let pedido of pedidosRecentes">
                <td class="number">{{ pedido.numero }}</td>
                <td class="client">{{ pedido.clienteNome }}</td>
                <td class="value">R$ {{ pedido.total | number: '1.2-2' }}</td>
                <td class="status">
                  <span [class]="'status-badge ' + (pedido.status | lowercase)">
                    {{ pedido.status }}
                  </span>
                </td>
                <td class="type">{{ pedido.tipoEntrega }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly ui = inject(UiService);
  private readonly auth = inject(AuthService);
  private readonly estabelecimento = inject(EstabelecimentoService);
  private readonly dashboard = inject(DashboardService);
  private readonly pedidos = inject(PedidosService);
  private readonly clientesService = inject(ClientesService);
  private destroy$ = new Subject<void>();

  statusLoja$ = this.estabelecimento.getStatusLoja$();
  metricas: DashboardMetricas | null = null;
  vendasPorPeriodo: VendasPorPeriodo[] = [];
  produtosMaisVendidos: ProdutoMaisVendido[] = [];
  pedidosRecentes: Pedido[] = [];
  clientesCadastrados: import('../models').Cliente[] = [];
  estabelecimentoId: number = 0;
  statusLoja: StatusLoja = 'Fechado';
  horaAtual = '';
  proximoFechamento = '';
  private configuracao: ConfiguracaoLoja | null = null;
  private relogioId: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.statusLoja$.pipe(takeUntil(this.destroy$)).subscribe(status => {
      this.statusLoja = status;
      this.atualizarProximoFechamento();
    });

    this.estabelecimento.getConfiguracao$().pipe(takeUntil(this.destroy$)).subscribe(config => {
      this.configuracao = config;
      this.atualizarProximoFechamento();
    });

    this.dashboard.getMetricas$().pipe(takeUntil(this.destroy$)).subscribe(metricas => {
      this.metricas = metricas;
    });

    this.dashboard.getVendasPorPeriodo$().pipe(takeUntil(this.destroy$)).subscribe(vendas => {
      this.vendasPorPeriodo = vendas;
    });

    this.dashboard.getProdutosMaisVendidos$().pipe(takeUntil(this.destroy$)).subscribe(produtos => {
      this.produtosMaisVendidos = produtos;
    });

    this.pedidos.getPedidos$().pipe(takeUntil(this.destroy$)).subscribe(pedidos => {
      this.pedidosRecentes = pedidos.slice(0, 5);
    });

    const sessao = this.auth.getSessao();
    const estabelecimentoId = sessao?.estabelecimentoId ?? 0;
    this.estabelecimentoId = estabelecimentoId;

    if (estabelecimentoId > 0) {
      this.dashboard.carregarMetricas(estabelecimentoId).catch(error => {
        console.error('Erro ao carregar métricas de dashboard:', error);
      });
      this.dashboard.carregarVendasPorPeriodo(estabelecimentoId).catch(error => {
        console.error('Erro ao carregar vendas por período:', error);
      });
      this.dashboard.carregarProdutosMaisVendidos(estabelecimentoId).catch(error => {
        console.error('Erro ao carregar produtos mais vendidos:', error);
      });
      this.pedidos.carregarPedidos(estabelecimentoId).catch(error => {
        console.error('Erro ao carregar pedidos recentes:', error);
      });
      this.clientesService.carregarClientes(estabelecimentoId).catch(error => {
        console.error('Erro ao carregar clientes:', error);
      });
      this.clientesService.getClientes$().pipe(takeUntil(this.destroy$)).subscribe(list => this.clientesCadastrados = list);
    }

    this.atualizarHora();
    this.relogioId = setInterval(() => this.atualizarHora(), 1000);
  }

  ngOnDestroy(): void {
    if (this.relogioId) {
      clearInterval(this.relogioId);
    }

    this.destroy$.next();
    this.destroy$.complete();
  }

  async abrirExpediente(): Promise<void> {
    try {
      await this.estabelecimento.abrirExpediente();
    } catch (error) {
      console.error('Erro ao abrir expediente:', error);
    }
  }

  async encerrarExpediente(): Promise<void> {
    const confirmado = await this.ui.confirmar(
      'Encerrar Expediente',
      'Tem certeza que deseja encerrar o expediente? Novos pedidos não serão aceitos.'
    );

    if (confirmado) {
      try {
        await this.estabelecimento.encerrarExpediente();
      } catch (error) {
        console.error('Erro ao encerrar expediente:', error);
      }
    }
  }

  async pausarLoja(): Promise<void> {
    try {
      await this.estabelecimento.pausarTemporariamente();
    } catch (error) {
      console.error('Erro ao pausar loja:', error);
    }
  }

  async reabrirLoja(): Promise<void> {
    try {
      await this.estabelecimento.reabrirLoja();
    } catch (error) {
      console.error('Erro ao reabrir loja:', error);
    }
  }

  private atualizarHora(): void {
    const agora = new Date();
    this.horaAtual = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.estabelecimento.sincronizarStatusComHorarioAtual();
    this.atualizarProximoFechamento();
  }

  private atualizarProximoFechamento(): void {
    const horarios = this.configuracao?.horarios ?? [];
    const hoje = this.diaSemanaAtual();
    const horarioHoje = horarios.find(h => this.normalizarDiaSemana(h.diaSemana) === hoje);

    this.proximoFechamento = horarioHoje?.aberto ? horarioHoje.horarioFechamento : '';
  }

  private diaSemanaAtual(): string {
    const dias = ['Domingo', 'Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado'];
    return dias[new Date().getDay()];
  }

  private normalizarDiaSemana(dia: string): string {
    return dia
      .replace('TerÃ§a', 'Terca')
      .replace('Terça', 'Terca')
      .replace('SÃ¡bado', 'Sabado')
      .replace('Sábado', 'Sabado')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  alturaBarraVendas(valor: number): number {
    const maiorValor = Math.max(...this.vendasPorPeriodo.map(venda => venda.valor), 0);
    if (maiorValor <= 0) {
      return 0;
    }

    return Math.max((valor / maiorValor) * 100, valor > 0 ? 6 : 0);
  }

  larguraProdutoMaisVendido(quantidade: number): number {
    const maiorQuantidade = Math.max(...this.produtosMaisVendidos.map(produto => produto.quantidade), 0);
    if (maiorQuantidade <= 0) {
      return 0;
    }

    return Math.max((quantidade / maiorQuantidade) * 100, quantidade > 0 ? 8 : 0);
  }

  formatarMoeda(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  }
}
