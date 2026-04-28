import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiService } from '../services/ui.service';
import { EstabelecimentoService } from '../services/estabelecimento.service';
import { ConfiguracaoLoja, HorarioFuncionamento } from '../models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-configuracoes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Configurações da Loja</h1>
        <p class="subtitle">Gerencie as configurações do seu estabelecimento</p>
      </div>

      <div *ngIf="config" class="config-sections">
        <!-- Informações Básicas -->
        <section class="card config-section">
          <h2>Informações Básicas</h2>
          <div class="form-grid">
            <div class="form-group">
              <label>Nome da Loja</label>
              <input type="text" [(ngModel)]="config.nome" />
            </div>
            <div class="form-group">
              <label>WhatsApp</label>
              <input type="text" [(ngModel)]="config.whatsapp" placeholder="5511987654321" />
            </div>
            <div class="form-group">
              <label>Instagram</label>
              <input type="text" [(ngModel)]="config.instagram" placeholder="@suasloja" />
            </div>
            <div class="form-group">
              <label>Endereço</label>
              <input type="text" [(ngModel)]="config.endereco" />
            </div>
          </div>
        </section>

        <!-- Entrega -->
        <section class="card config-section">
          <h2>Configurações de Entrega</h2>
          <div class="form-grid">
            <div class="form-group">
              <label>Taxa de Entrega (R$)</label>
              <input type="number" [(ngModel)]="config.taxaEntrega" step="0.01" />
            </div>
            <div class="form-group">
              <label>Raio de Entrega (km)</label>
              <input type="number" [(ngModel)]="config.raioEntrega" step="0.1" />
            </div>
            <div class="form-group">
              <label>Tempo Médio de Preparo (min)</label>
              <input type="number" [(ngModel)]="config.tempoMedioPreparo" />
            </div>
          </div>
        </section>

        <!-- Horários de Funcionamento -->
        <section class="card config-section horarios-section">
          <div class="horarios-header">
            <h2>Horários de Funcionamento</h2>
            <div class="horario-buttons">
              <button class="btn small" (click)="copiarParaTodos()">Copiar para Todos</button>
              <button class="btn small" (click)="copiarParaUteis()">Copiar Dias Úteis</button>
              <button class="btn small" (click)="copiarParaFimSemana()">Copiar Fim de Semana</button>
            </div>
          </div>

          <div class="horarios-grid">
            <div *ngFor="let h of config.horarios; let i = index" class="horario-card">
              <div class="dia-header">
                <label class="checkbox">
                  <input type="checkbox" [(ngModel)]="h.aberto" />
                  <span class="dia-nome">{{ h.diaSemana }}</span>
                </label>
              </div>

              <div *ngIf="h.aberto" class="horario-inputs">
                <div class="input-row">
                  <input type="time" [(ngModel)]="h.horarioAbertura" placeholder="Abertura" />
                  <input type="time" [(ngModel)]="h.horarioFechamento" placeholder="Fechamento" />
                </div>

                <label class="intervalo-check">
                  <input type="checkbox" [(ngModel)]="h.temIntervalo" />
                  <span>Tem intervalo?</span>
                </label>

                <div *ngIf="h.temIntervalo" class="input-row">
                  <input type="time" [(ngModel)]="h.intervaloFechaAs" placeholder="Fecha às" />
                  <input type="time" [(ngModel)]="h.intervaloReabreAs" placeholder="Reabre às" />
                </div>
              </div>

              <div *ngIf="!h.aberto" class="closed">
                <p>Fechado neste dia</p>
              </div>
            </div>
          </div>
        </section>

        <!-- Pedidos Agendados -->
        <section class="card config-section">
          <h2>Configurações de Pedidos</h2>
          <div class="options-list">
            <label class="option">
              <input type="checkbox" [(ngModel)]="config.aceitarPedidosAgendados" />
              <span>Aceitar pedidos agendados fora do horário</span>
            </label>

            <label class="option">
              <input type="checkbox" [(ngModel)]="config.abrirAutomaticamente" />
              <span>Abrir automaticamente conforme horário cadastrado</span>
            </label>

            <label class="option">
              <input type="checkbox" [(ngModel)]="config.fecharAutomaticamente" />
              <span>Fechar automaticamente conforme horário cadastrado</span>
            </label>

            <div class="option-with-input">
              <label>Aceitar pedidos até (minutos antes do fechamento):</label>
              <input type="number" [(ngModel)]="config.aceitarPedidosAte" min="0" max="120" />
            </div>
          </div>
        </section>

        <!-- Botão Salvar -->
        <div class="save-section">
          <button class="btn primary large" (click)="salvarConfiguracao()">
            💾 Salvar Configurações
          </button>
        </div>
      </div>
    </div>
  `,
  styleUrl: './configuracoes.component.scss'
})
export class ConfiguracoesComponent implements OnInit, OnDestroy {
  private readonly ui = inject(UiService);
  private readonly estabelecimento = inject(EstabelecimentoService);
  private destroy$ = new Subject<void>();

  config: ConfiguracaoLoja | null = null;
  configBackup: ConfiguracaoLoja | null = null;

  ngOnInit(): void {
    this.estabelecimento.getConfiguracao$().pipe(takeUntil(this.destroy$)).subscribe(config => {
      if (config) {
        this.config = JSON.parse(JSON.stringify(config)); // deep copy
        this.configBackup = JSON.parse(JSON.stringify(config));
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  copiarParaTodos(): void {
    if (!this.config || !this.config.horarios.length) return;
    const primeiro = this.config.horarios[0];
    this.config.horarios.forEach(h => {
      h.aberto = primeiro.aberto;
      h.horarioAbertura = primeiro.horarioAbertura;
      h.horarioFechamento = primeiro.horarioFechamento;
      h.temIntervalo = primeiro.temIntervalo;
      h.intervaloFechaAs = primeiro.intervaloFechaAs;
      h.intervaloReabreAs = primeiro.intervaloReabreAs;
    });
    this.ui.mostrarToast('Horários copiados para todos os dias!', 'sucesso');
  }

  copiarParaUteis(): void {
    if (!this.config || !this.config.horarios.length) return;
    const segunda = this.config.horarios.find(h => h.diaSemana === 'Segunda');
    if (segunda) {
      ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'].forEach(dia => {
        const h = this.config!.horarios.find(h => h.diaSemana === dia);
        if (h) {
          h.aberto = segunda.aberto;
          h.horarioAbertura = segunda.horarioAbertura;
          h.horarioFechamento = segunda.horarioFechamento;
          h.temIntervalo = segunda.temIntervalo;
          h.intervaloFechaAs = segunda.intervaloFechaAs;
          h.intervaloReabreAs = segunda.intervaloReabreAs;
        }
      });
      this.ui.mostrarToast('Horários copiados para dias úteis!', 'sucesso');
    }
  }

  copiarParaFimSemana(): void {
    if (!this.config || !this.config.horarios.length) return;
    const sabado = this.config.horarios.find(h => h.diaSemana === 'Sábado');
    if (sabado) {
      ['Sábado', 'Domingo'].forEach(dia => {
        const h = this.config!.horarios.find(h => h.diaSemana === dia);
        if (h) {
          h.aberto = sabado.aberto;
          h.horarioAbertura = sabado.horarioAbertura;
          h.horarioFechamento = sabado.horarioFechamento;
          h.temIntervalo = sabado.temIntervalo;
          h.intervaloFechaAs = sabado.intervaloFechaAs;
          h.intervaloReabreAs = sabado.intervaloReabreAs;
        }
      });
      this.ui.mostrarToast('Horários copiados para fim de semana!', 'sucesso');
    }
  }

  async salvarConfiguracao(): Promise<void> {
    if (!this.config) return;
    try {
      await this.estabelecimento.salvarConfiguracao(this.config);
      this.configBackup = JSON.parse(JSON.stringify(this.config));
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }
  }
}
