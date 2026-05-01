import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotasFiscaisService } from '../services/notas-fiscais.service';
import { NotaFiscalManual, PedidoFiscalResumo, StatusNotaFiscalManual } from '../models';
import { cnpjValido, cpfValido, formatarCnpj, formatarCpf } from '../utils/validacao-br';

interface MovimentoFinanceiro {
  id: number;
  dataVenda: string;
  clienteId: number;
  nomeProduto?: string | null;
  descricaoProduto?: string | null;
  quantidade: number;
  valorUnitario: number;
  valorCusto: number;
  statusPedido: string;
  modoAtendimento?: string | null;
}

@Component({
  selector: 'app-financeiro',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Financeiro</h1>
      </div>

      <div class="kpi-row">
        <div class="kpi-card card">
          <div class="kpi-icon">💰</div>
          <div>
            <p class="label">Receita Mês</p>
            <p class="value">R$ {{ receitaMes | number: '1.2-2' }}</p>
          </div>
        </div>

        <div class="kpi-card card">
          <div class="kpi-icon">💸</div>
          <div>
            <p class="label">Despesas Mês</p>
            <p class="value">R$ {{ despesasMes | number: '1.2-2' }}</p>
          </div>
        </div>

        <div class="kpi-card card">
          <div class="kpi-icon">💹</div>
          <div>
            <p class="label">Lucro Estimado</p>
            <p class="value">R$ {{ lucroEstimado | number: '1.2-2' }}</p>
          </div>
        </div>
      </div>

      <div class="card">
        <h2>Movimentações Recentes</h2>
        <p class="todo" *ngIf="carregando">Carregando movimentações...</p>
        <p class="todo" *ngIf="!carregando && erro">{{ erro }}</p>
        <p class="todo" *ngIf="!carregando && !erro && movimentacoesRecentes.length === 0">Nenhuma movimentação encontrada.</p>

        <div class="finance-table" *ngIf="!carregando && !erro && movimentacoesRecentes.length > 0">
          <div class="finance-row header">
            <span>Data</span>
            <span>Produto</span>
            <span>Qtd.</span>
            <span>Receita</span>
            <span>Custo</span>
            <span>Lucro</span>
          </div>

          <div class="finance-row" *ngFor="let movimento of movimentacoesRecentes">
            <span>{{ movimento.dataVenda | date: 'dd/MM/yyyy HH:mm' }}</span>
            <span>{{ movimento.nomeProduto || movimento.descricaoProduto || 'Produto' }}</span>
            <span>{{ movimento.quantidade }}</span>
            <span>R$ {{ valorVenda(movimento) | number: '1.2-2' }}</span>
            <span>R$ {{ valorCusto(movimento) | number: '1.2-2' }}</span>
            <strong>R$ {{ lucro(movimento) | number: '1.2-2' }}</strong>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrl: './financeiro.component.scss'
})
export class FinanceiroComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiBase = 'http://localhost:5294/api';

  receitaMes = 0;
  despesasMes = 0;
  lucroEstimado = 0;
  carregando = true;
  erro = '';
  movimentacoesRecentes: MovimentoFinanceiro[] = [];

  async ngOnInit(): Promise<void> {
    const estabelecimentoId = this.auth.getSessao()?.estabelecimentoId ?? 0;
    if (estabelecimentoId <= 0) {
      this.carregando = false;
      this.erro = 'Estabelecimento não encontrado na sessão.';
      return;
    }

    try {
      const historico = await firstValueFrom(
        this.http.get<MovimentoFinanceiro[]>(`${this.apiBase}/Compra/historico?estabelecimentoId=${estabelecimentoId}`)
      );

      this.atualizarResumo(historico ?? []);
      this.movimentacoesRecentes = (historico ?? [])
        .sort((a, b) => new Date(b.dataVenda).getTime() - new Date(a.dataVenda).getTime())
        .slice(0, 12);
    } catch (error) {
      console.error('Erro ao carregar financeiro:', error);
      this.erro = 'Não foi possível carregar as informações financeiras.';
    } finally {
      this.carregando = false;
    }
  }

  valorVenda(movimento: MovimentoFinanceiro): number {
    return Number(movimento.valorUnitario) * Number(movimento.quantidade);
  }

  valorCusto(movimento: MovimentoFinanceiro): number {
    return Number(movimento.valorCusto) * Number(movimento.quantidade);
  }

  lucro(movimento: MovimentoFinanceiro): number {
    return this.valorVenda(movimento) - this.valorCusto(movimento);
  }

  private atualizarResumo(historico: MovimentoFinanceiro[]): void {
    const agora = new Date();
    const historicoMes = historico.filter(item => {
      const data = new Date(item.dataVenda);
      return data.getMonth() === agora.getMonth() && data.getFullYear() === agora.getFullYear();
    });

    this.receitaMes = historicoMes.reduce((total, item) => total + this.valorVenda(item), 0);
    this.despesasMes = historicoMes.reduce((total, item) => total + this.valorCusto(item), 0);
    this.lucroEstimado = this.receitaMes - this.despesasMes;
  }
}

@Component({
  selector: 'app-relatorios',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Relatórios</h1>
      </div>

      <div class="card">
        <!-- TODO: Implementar endpoints:
          GET /api/Relatorio/vendas-dia/{id}
          GET /api/Relatorio/vendas-semana/{id}
          GET /api/Relatorio/vendas-mes/{id}
          GET /api/Relatorio/horarios-pico/{id}
        -->
        <p class="todo">Seção de relatórios em desenvolvimento...</p>
      </div>
    </div>
  `,
  styleUrl: './relatorios.component.scss'
})
export class RelatoriosComponent {}

@Component({
  selector: 'app-pagamentos',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Pagamentos</h1>
      </div>

      <div class="card">
        <h2>Métodos de Pagamento Configurados</h2>
        <!-- TODO: Implementar endpoints:
          GET /api/Pagamento/metodos/{id}
          POST /api/Pagamento/configurar-mercado-pago
          POST /api/Pagamento/configurar-pagbank
          POST /api/Pagamento/configurar-stripe
        -->
        <p class="todo">Configuração de pagamentos em desenvolvimento...</p>
      </div>
    </div>
  `,
  styleUrl: './pagamentos.component.scss'
})
export class PagamentosComponent {}

@Component({
  selector: 'app-notas-fiscais',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Notas Fiscais</h1>
        <p class="subtitle">Controle interno e manual de notas emitidas fora do sistema</p>
      </div>

      <div class="kpi-row">
        <div class="kpi-card card">
          <div>
            <p class="label">Pendentes</p>
            <p class="value">{{ pendentes.length }}</p>
          </div>
        </div>

        <div class="kpi-card card">
          <div>
            <p class="label">Emitidas manualmente</p>
            <p class="value">{{ totalPorStatus('EmitidaManualmente') }}</p>
          </div>
        </div>

        <div class="kpi-card card">
          <div>
            <p class="label">Canceladas</p>
            <p class="value">{{ totalPorStatus('Cancelada') }}</p>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="tabs">
          <button type="button" [class.active]="abaAtiva === 'pendentes'" (click)="abaAtiva = 'pendentes'">Pendentes</button>
          <button type="button" [class.active]="abaAtiva === 'pedidos'" (click)="abaAtiva = 'pedidos'">Pedidos</button>
          <button type="button" [class.active]="abaAtiva === 'historico'" (click)="abaAtiva = 'historico'">Histórico</button>
        </div>

        <p class="todo" *ngIf="carregando">Carregando notas fiscais...</p>
        <p class="todo" *ngIf="!carregando && erro">{{ erro }}</p>

        <div class="fiscal-layout" *ngIf="!carregando && !erro">
          <div class="fiscal-list" *ngIf="abaAtiva === 'pendentes'">
            <p class="empty" *ngIf="pendentes.length === 0">Nenhuma nota pendente.</p>
            <button type="button" class="fiscal-row" *ngFor="let nota of pendentes" (click)="selecionarNota(nota)">
              <span>
                <strong>Pedido #{{ nota.pedidoId }}</strong>
                <small>{{ nota.pedido?.numeroPedido || nota.pedido?.nomeProduto || 'Pedido com nota pendente' }}</small>
              </span>
              <em>{{ labelStatus(nota.status) }}</em>
            </button>
          </div>

          <div class="fiscal-list" *ngIf="abaAtiva === 'pedidos'">
            <p class="empty" *ngIf="pedidos.length === 0">Nenhum pedido finalizado encontrado.</p>
            <div class="fiscal-row pedido-row" *ngFor="let pedido of pedidos">
              <button type="button" (click)="selecionarPedido(pedido)">
                <span>
                  <strong>Pedido #{{ pedido.id }}</strong>
                  <small>{{ pedido.numeroPedido || pedido.nomeProduto || 'Produto' }} - {{ pedido.clienteNome || 'Cliente' }} - R$ {{ pedido.total | number: '1.2-2' }}</small>
                </span>
                <em>{{ labelStatus(pedido.ultimaNota?.status || 'NaoSolicitada') }}</em>
              </button>
              <button type="button" class="btn small" (click)="marcarPendente(pedido)" [disabled]="pedido.ultimaNota?.status === 'Pendente'">
                Precisa emitir
              </button>
            </div>
          </div>

          <div class="fiscal-list" *ngIf="abaAtiva === 'historico'">
            <p class="empty" *ngIf="historico.length === 0">Nenhum registro fiscal manual encontrado.</p>
            <button type="button" class="fiscal-row" *ngFor="let nota of historico" (click)="selecionarNota(nota)">
              <span>
                <strong>Pedido #{{ nota.pedidoId }}</strong>
                <small>{{ nota.numero ? 'NF ' + nota.numero : 'Sem número informado' }}</small>
              </span>
              <em>{{ labelStatus(nota.status) }}</em>
            </button>
          </div>

          <form class="details-panel" *ngIf="pedidoSelecionado || notaSelecionada" (ngSubmit)="salvarNota()">
            <div class="details-heading">
              <div>
                <h2>Detalhes da nota</h2>
                <p>Pedido #{{ pedidoSelecionado?.id || notaSelecionada?.pedidoId }}</p>
              </div>
              <span class="status-pill">{{ labelStatus(form.status) }}</span>
            </div>

            <label>
              Status da nota
              <select [(ngModel)]="form.status" name="status">
                <option value="NaoSolicitada">Não solicitada</option>
                <option value="Pendente">Pendente</option>
                <option value="EmitidaManualmente">Emitida manualmente</option>
                <option value="Cancelada">Cancelada</option>
              </select>
            </label>

            <div class="form-grid">
              <label>
                Número
                <input type="text" [(ngModel)]="form.numero" name="numero" />
              </label>

              <label>
                Série
                <input type="text" [(ngModel)]="form.serie" name="serie" />
              </label>
            </div>

            <label>
              Chave de acesso
              <input type="text" [(ngModel)]="form.chaveAcesso" name="chaveAcesso" />
            </label>

            <label>
              Descricao
              <textarea rows="3" [(ngModel)]="form.descricao" name="descricao"></textarea>
            </label>

            <div class="form-grid">
              <label>
                Cliente
                <input type="text" [(ngModel)]="form.clienteNome" name="clienteNome" />
              </label>

              <label>
                Documento
                <input type="text" [(ngModel)]="form.clienteDocumento" name="clienteDocumento" placeholder="RG, IE ou outro" />
              </label>
            </div>

            <div class="form-grid">
              <label>
                CPF
                <input type="text" [(ngModel)]="form.clienteCpf" (ngModelChange)="formatarCpfCliente($event)" name="clienteCpf" maxlength="14" />
              </label>

              <label>
                CNPJ
                <input type="text" [(ngModel)]="form.clienteCnpj" (ngModelChange)="formatarCnpjCliente($event)" name="clienteCnpj" maxlength="18" />
              </label>
            </div>

            <label>
              Observações fiscais
              <textarea rows="4" [(ngModel)]="form.observacoesFiscais" name="observacoesFiscais"></textarea>
            </label>

            <div class="form-grid">
              <label>
                PDF/DANFE
                <input type="file" accept="application/pdf,.pdf" (change)="selecionarArquivo($event, 'pdf')" />
              </label>

              <label>
                XML
                <input type="file" accept="application/xml,text/xml,.xml" (change)="selecionarArquivo($event, 'xml')" />
              </label>
            </div>

            <div class="arquivo-links" *ngIf="notaSelecionada">
              <a *ngIf="notaSelecionada.temArquivoNota" [href]="urlArquivoNota(notaSelecionada)" target="_blank" rel="noopener">Abrir arquivo da nota</a>
              <a *ngIf="notaSelecionada.temPdfDanfe" [href]="urlPdf(notaSelecionada)" target="_blank" rel="noopener">Abrir PDF/DANFE</a>
              <a *ngIf="notaSelecionada.temXml" [href]="urlXml(notaSelecionada)" target="_blank" rel="noopener">Baixar XML</a>
            </div>

            <div class="pedido-historico" *ngIf="historicoPedido.length > 0">
              <h3>Histórico do pedido</h3>
              <div class="history-item" *ngFor="let nota of historicoPedido">
                <strong>{{ labelStatus(nota.status) }}</strong>
                <span>{{ nota.atualizadoEm | date: 'dd/MM/yyyy HH:mm' }}</span>
              </div>
            </div>

            <button type="submit" class="btn primary" [disabled]="salvando">
              {{ salvando ? 'Salvando...' : 'Salvar controle manual' }}
            </button>
          </form>
        </div>
      </div>
    </div>
  `,
  styleUrl: './notas-fiscais.component.scss'
})
export class NotasFiscaisComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly notasService = inject(NotasFiscaisService);

  estabelecimentoId = 0;
  carregando = true;
  salvando = false;
  erro = '';
  abaAtiva: 'pendentes' | 'pedidos' | 'historico' = 'pendentes';

  pedidos: PedidoFiscalResumo[] = [];
  pendentes: NotaFiscalManual[] = [];
  historico: NotaFiscalManual[] = [];
  historicoPedido: NotaFiscalManual[] = [];
  pedidoSelecionado: PedidoFiscalResumo | null = null;
  notaSelecionada: NotaFiscalManual | null = null;
  pdfDanfe: File | null = null;
  xml: File | null = null;

  form = {
    status: 'Pendente' as StatusNotaFiscalManual,
    numero: '',
    serie: '',
    chaveAcesso: '',
    descricao: '',
    clienteNome: '',
    clienteDocumento: '',
    clienteCpf: '',
    clienteCnpj: '',
    observacoesFiscais: ''
  };

  async ngOnInit(): Promise<void> {
    this.estabelecimentoId = this.auth.getSessao()?.estabelecimentoId ?? 0;
    if (this.estabelecimentoId <= 0) {
      this.erro = 'Estabelecimento não encontrado na sessão.';
      this.carregando = false;
      return;
    }

    await this.carregarDados();
  }

  async carregarDados(): Promise<void> {
    this.carregando = true;
    this.erro = '';

    try {
      const [pedidos, pendentes, historico] = await Promise.all([
        this.notasService.getPedidos(this.estabelecimentoId),
        this.notasService.getPendentes(this.estabelecimentoId),
        this.notasService.getHistorico(this.estabelecimentoId)
      ]);

      this.pedidos = pedidos;
      this.pendentes = pendentes;
      this.historico = historico;
    } catch (error) {
      console.error('Erro ao carregar notas fiscais:', error);
      this.erro = 'Não foi possível carregar o controle manual de notas fiscais.';
    } finally {
      this.carregando = false;
    }
  }

  async marcarPendente(pedido: PedidoFiscalResumo): Promise<void> {
    try {
      const nota = await this.notasService.marcarPedido(pedido.id, this.estabelecimentoId, true);
      this.notaSelecionada = nota;
      this.pedidoSelecionado = null;
      this.preencherForm(nota);
      await this.carregarDados();
      await this.carregarHistoricoPedido(nota.pedidoId);
    } catch (error) {
      console.error('Erro ao marcar pedido:', error);
      this.erro = 'Não foi possível marcar o pedido como pendente de nota.';
    }
  }

  async selecionarPedido(pedido: PedidoFiscalResumo): Promise<void> {
    this.pedidoSelecionado = pedido;
    this.notaSelecionada = pedido.ultimaNota ?? null;
    this.preencherForm(pedido.ultimaNota ?? null);
    await this.carregarHistoricoPedido(pedido.id);
  }

  async selecionarNota(nota: NotaFiscalManual): Promise<void> {
    this.notaSelecionada = nota;
    this.pedidoSelecionado = null;
    this.preencherForm(nota);
    await this.carregarHistoricoPedido(nota.pedidoId);
  }

  selecionarArquivo(event: Event, tipo: 'pdf' | 'xml'): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0] ?? null;

    if (tipo === 'pdf') {
      this.pdfDanfe = arquivo;
    } else {
      this.xml = arquivo;
    }
  }

  async salvarNota(): Promise<void> {
    const pedidoId = this.notaSelecionada?.pedidoId ?? this.pedidoSelecionado?.id ?? 0;
    if (pedidoId <= 0) {
      return;
    }

    const erroDocumento = this.validarDocumentosCliente();
    if (erroDocumento) {
      this.erro = erroDocumento;
      return;
    }

    this.salvando = true;
    try {
      const payload = {
        estabelecimentoId: this.estabelecimentoId,
        status: this.form.status,
        numero: this.form.numero,
        serie: this.form.serie,
        chaveAcesso: this.form.chaveAcesso,
        descricao: this.form.descricao,
        clienteNome: this.form.clienteNome,
        clienteDocumento: this.form.clienteDocumento,
        clienteCpf: this.form.clienteCpf,
        clienteCnpj: this.form.clienteCnpj,
        observacoesFiscais: this.form.observacoesFiscais,
        pdfDanfe: this.pdfDanfe,
        xml: this.xml
      };

      this.notaSelecionada = this.notaSelecionada
        ? await this.notasService.atualizarNota(this.notaSelecionada.id, payload)
        : await this.notasService.criarNota(pedidoId, payload);

      this.pedidoSelecionado = null;
      this.pdfDanfe = null;
      this.xml = null;
      await this.carregarDados();
      await this.carregarHistoricoPedido(this.notaSelecionada.pedidoId);
    } catch (error) {
      console.error('Erro ao salvar nota fiscal manual:', error);
      this.erro = 'Não foi possível salvar os dados manuais da nota fiscal.';
    } finally {
      this.salvando = false;
    }
  }

  labelStatus(status: StatusNotaFiscalManual): string {
    const labels: Record<StatusNotaFiscalManual, string> = {
      NaoSolicitada: 'Não solicitada',
      Pendente: 'Pendente',
      EmitidaManualmente: 'Emitida manualmente',
      Cancelada: 'Cancelada'
    };

    return labels[status];
  }

  totalPorStatus(status: StatusNotaFiscalManual): number {
    return this.historico.filter(n => n.status === status).length;
  }

  urlPdf(nota: NotaFiscalManual): string {
    return this.notasService.urlPdf(nota.id, this.estabelecimentoId);
  }

  urlXml(nota: NotaFiscalManual): string {
    return this.notasService.urlXml(nota.id, this.estabelecimentoId);
  }

  urlArquivoNota(nota: NotaFiscalManual): string {
    return this.notasService.urlArquivoNota(nota.id, this.estabelecimentoId);
  }

  formatarCpfCliente(valor: string): void {
    this.form.clienteCpf = formatarCpf(valor);
  }

  formatarCnpjCliente(valor: string): void {
    this.form.clienteCnpj = formatarCnpj(valor);
  }

  private async carregarHistoricoPedido(pedidoId: number): Promise<void> {
    this.historicoPedido = await this.notasService.getHistoricoPorPedido(pedidoId, this.estabelecimentoId);
  }

  private validarDocumentosCliente(): string | null {
    if (this.form.clienteCpf.trim() && !cpfValido(this.form.clienteCpf)) {
      return 'Informe um CPF valido para o cliente.';
    }

    if (this.form.clienteCnpj.trim() && !cnpjValido(this.form.clienteCnpj)) {
      return 'Informe um CNPJ valido para o cliente.';
    }

    return null;
  }

  private preencherForm(nota: NotaFiscalManual | null): void {
    this.form = {
      status: nota?.status ?? 'Pendente',
      numero: nota?.numero ?? '',
      serie: nota?.serie ?? '',
      chaveAcesso: nota?.chaveAcesso ?? '',
      descricao: nota?.descricao ?? this.pedidoSelecionado?.nomeProduto ?? '',
      clienteNome: nota?.clienteNome ?? this.pedidoSelecionado?.clienteNome ?? '',
      clienteDocumento: nota?.clienteDocumento ?? '',
      clienteCpf: nota?.clienteCpf ?? '',
      clienteCnpj: nota?.clienteCnpj ?? '',
      observacoesFiscais: nota?.observacoesFiscais ?? ''
    };
  }
}
