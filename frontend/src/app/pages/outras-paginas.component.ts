import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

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
            <p class="value">R$ 52.340,80</p>
          </div>
        </div>

        <div class="kpi-card card">
          <div class="kpi-icon">💸</div>
          <div>
            <p class="label">Despesas Mês</p>
            <p class="value">R$ 18.200,00</p>
          </div>
        </div>

        <div class="kpi-card card">
          <div class="kpi-icon">💹</div>
          <div>
            <p class="label">Lucro Estimado</p>
            <p class="value">R$ 34.140,80</p>
          </div>
        </div>
      </div>

      <div class="card">
        <h2>Movimentações Recentes</h2>
        <!-- TODO: Implementar endpoint GET /api/Financeiro/movimentacoes/{id} -->
        <p class="todo">Aguardando implementação do backend...</p>
      </div>
    </div>
  `,
  styleUrl: './financeiro.component.scss'
})
export class FinanceiroComponent {}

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
  imports: [CommonModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Notas Fiscais</h1>
      </div>

      <div class="card">
        <!-- TODO: Implementar endpoints:
          GET /api/NotaFiscal/estabelecimento/{id}
          POST /api/NotaFiscal/emitir
          GET /api/NotaFiscal/{id}/download
        -->
        <p class="todo">Gerenciamento de notas fiscais em desenvolvimento...</p>
      </div>
    </div>
  `,
  styleUrl: './notas-fiscais.component.scss'
})
export class NotasFiscaisComponent {}
