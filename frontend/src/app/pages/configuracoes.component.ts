import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiService } from '../services/ui.service';
import { EstabelecimentoService } from '../services/estabelecimento.service';
import { ConfiguracaoLoja, HorarioFuncionamento } from '../models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { cepValido, cpfOuCnpjValido, enderecoMinimoValido, formatarCep, formatarCpfCnpj } from '../utils/validacao-br';

interface EnderecoForm {
  cep: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  complemento: string;
}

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
              <label>CNPJ ou CPF da Loja</label>
              <input type="text" [(ngModel)]="config.documento" (ngModelChange)="formatarDocumentoLoja($event)" maxlength="18" placeholder="00.000.000/0000-00 ou 000.000.000-00" />
            </div>
          </div>

          <div class="media-grid">
            <div class="media-field">
              <label>Logo</label>
              <img *ngIf="config.logo" [src]="config.logo" alt="Logo da loja" />
              <span *ngIf="!config.logo">Sem logo cadastrada</span>
              <input type="file" accept="image/*" (change)="selecionarImagem($event, 'logo')" />
              <button type="button" class="btn small danger" *ngIf="config.logo" (click)="removerImagem('logo')">Remover logo</button>
            </div>

            <div class="media-field banner">
              <label>Banner</label>
              <img *ngIf="config.banner" [src]="config.banner" alt="Banner da loja" />
              <span *ngIf="!config.banner">Sem banner cadastrado</span>
              <input type="file" accept="image/*" (change)="selecionarImagem($event, 'banner')" />
              <button type="button" class="btn small danger" *ngIf="config.banner" (click)="removerImagem('banner')">Remover banner</button>
            </div>
          </div>
        </section>

        <section class="card config-section endereco-section">
          <div class="section-title-row">
            <div>
              <h2>Endereco do Estabelecimento</h2>
              <p>Essas informacoes aparecem para o cliente no cardapio.</p>
            </div>
          </div>

          <div class="endereco-grid">
            <div class="form-group cep-field">
              <label>CEP</label>
              <input type="text" [(ngModel)]="enderecoForm.cep" (ngModelChange)="formatarCepEndereco($event)" maxlength="9" inputmode="numeric" placeholder="00000-000" />
            </div>

            <div class="form-group street-field">
              <label>Endereco / Rua</label>
              <input type="text" [(ngModel)]="enderecoForm.rua" (ngModelChange)="atualizarEnderecoConfig()" placeholder="Rua, avenida ou travessa" />
            </div>

            <div class="form-group number-field">
              <label>Numero</label>
              <input type="text" [(ngModel)]="enderecoForm.numero" (ngModelChange)="atualizarEnderecoConfig()" placeholder="123" />
            </div>

            <div class="form-group">
              <label>Bairro</label>
              <input type="text" [(ngModel)]="enderecoForm.bairro" (ngModelChange)="atualizarEnderecoConfig()" placeholder="Centro" />
            </div>

            <div class="form-group">
              <label>Cidade</label>
              <input type="text" [(ngModel)]="enderecoForm.cidade" (ngModelChange)="atualizarEnderecoConfig()" placeholder="Sua cidade" />
            </div>

            <div class="form-group complement-field">
              <label>Complemento</label>
              <input type="text" [(ngModel)]="enderecoForm.complemento" (ngModelChange)="atualizarEnderecoConfig()" placeholder="Sala, bloco, ponto de referencia" />
            </div>
          </div>

          <div class="endereco-preview">
            <span>Previa para o cliente</span>
            <strong>{{ config.endereco || 'Endereco ainda nao informado' }}</strong>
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
  enderecoForm: EnderecoForm = this.criarEnderecoVazio();

  ngOnInit(): void {
    this.estabelecimento.getConfiguracao$().pipe(takeUntil(this.destroy$)).subscribe(config => {
      if (config) {
        const configAtual = JSON.parse(JSON.stringify(config)) as ConfiguracaoLoja;
        this.config = configAtual;
        this.configBackup = JSON.parse(JSON.stringify(configAtual));
        this.enderecoForm = this.parseEndereco(configAtual.endereco);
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
    const mensagemValidacao = this.validarConfiguracao();
    if (mensagemValidacao) {
      this.ui.mostrarToast(mensagemValidacao, 'erro');
      return;
    }

    try {
      this.atualizarEnderecoConfig();
      await this.estabelecimento.salvarConfiguracao(this.config);
      this.configBackup = JSON.parse(JSON.stringify(this.config));
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
    }
  }

  atualizarEnderecoConfig(): void {
    if (!this.config) return;

    const partes = [
      this.enderecoForm.rua,
      this.enderecoForm.numero,
      this.enderecoForm.bairro,
      this.enderecoForm.cidade,
      this.enderecoForm.cep,
      this.enderecoForm.complemento
    ]
      .map(parte => parte.trim())
      .filter(Boolean);

    this.config.endereco = partes.join(', ');
  }

  formatarDocumentoLoja(valor: string): void {
    if (!this.config) return;
    this.config.documento = formatarCpfCnpj(valor);
  }

  formatarCepEndereco(valor: string): void {
    this.enderecoForm.cep = formatarCep(valor);
    this.atualizarEnderecoConfig();
  }

  async selecionarImagem(event: Event, tipo: 'logo' | 'banner'): Promise<void> {
    if (!this.config) return;

    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0];
    if (!arquivo) return;

    const dataUrl = await this.lerArquivoComoDataUrl(arquivo);
    if (tipo === 'logo') {
      this.config.logo = dataUrl;
    } else {
      this.config.banner = dataUrl;
    }
  }

  removerImagem(tipo: 'logo' | 'banner'): void {
    if (!this.config) return;

    if (tipo === 'logo') {
      this.config.logo = '';
    } else {
      this.config.banner = '';
    }
  }

  private lerArquivoComoDataUrl(arquivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject('Falha ao ler imagem');
      reader.readAsDataURL(arquivo);
    });
  }

  private validarConfiguracao(): string | null {
    if (!this.config) return null;
    if (this.config.documento?.trim() && !cpfOuCnpjValido(this.config.documento)) {
      return 'Informe um CNPJ ou CPF valido para a loja.';
    }

    const temEndereco = [
      this.enderecoForm.cep,
      this.enderecoForm.rua,
      this.enderecoForm.numero,
      this.enderecoForm.bairro,
      this.enderecoForm.cidade
    ].some(valor => valor.trim());

    if (!temEndereco) return null;
    if (!cepValido(this.enderecoForm.cep)) return 'Informe um CEP valido.';
    if (!enderecoMinimoValido(`${this.enderecoForm.rua} ${this.enderecoForm.numero}`)) {
      return 'Informe rua e numero do endereco.';
    }
    if (!this.enderecoForm.bairro.trim()) return 'Informe o bairro.';
    if (!this.enderecoForm.cidade.trim()) return 'Informe a cidade.';
    return null;
  }

  private criarEnderecoVazio(): EnderecoForm {
    return {
      cep: '',
      rua: '',
      numero: '',
      bairro: '',
      cidade: '',
      complemento: ''
    };
  }

  private parseEndereco(endereco: string | null | undefined): EnderecoForm {
    const form = this.criarEnderecoVazio();
    const valor = endereco?.trim();
    if (!valor) return form;

    const cepMatch = valor.match(/\b\d{5}-?\d{3}\b/);
    if (cepMatch) {
      form.cep = cepMatch[0];
    }

    const partes = valor
      .replace(form.cep, '')
      .split(',')
      .map(parte => parte.trim())
      .filter(Boolean);

    form.rua = partes[0] ?? '';
    form.numero = partes[1] ?? '';
    form.bairro = partes[2] ?? '';
    form.cidade = partes[3] ?? '';
    form.complemento = partes.slice(4).join(', ');

    return form;
  }
}
