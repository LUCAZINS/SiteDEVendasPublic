import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UiService } from '../services/ui.service';
import { EstabelecimentoService } from '../services/estabelecimento.service';
import { CadastroEstabelecimentoDto, TipoNegocio } from '../models';
import { cepValido, cpfOuCnpjValido, emailValido, enderecoMinimoValido, formatarCep, formatarCpfCnpj } from '../utils/validacao-br';

@Component({
  selector: 'app-cadastro-estabelecimento',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="cadastro-container">
      <div class="cadastro-card">
        <div class="cadastro-header">
          <div>
            <h1>Cadastro do Estabelecimento</h1>
            <p>Envie seus dados e aguarde aprovação do administrador.</p>
          </div>
          <button class="btn secondary" type="button" (click)="router.navigate(['/login'])">
            Voltar ao login
          </button>
        </div>

        <form class="cadastro-form" (ngSubmit)="enviarCadastro()">
          <section class="section-block">
            <h2>Dados de acesso</h2>
            <div class="field-grid">
              <label>
                Nome do responsável
                <input type="text" [(ngModel)]="form.nomeResponsavel" name="nomeResponsavel" />
              </label>
              <label>
                E-mail
                <input type="email" [(ngModel)]="form.email" name="email" (blur)="normalizarEmail()" />
              </label>
              <label>
                Senha
                <input type="password" [(ngModel)]="form.senha" name="senha" />
              </label>
              <label>
                Confirmar senha
                <input type="password" [(ngModel)]="form.confirmarSenha" name="confirmarSenha" />
              </label>
              <label>
                Telefone/WhatsApp
                <input type="tel" [(ngModel)]="form.telefone" name="telefone" />
              </label>
            </div>
          </section>

          <section class="section-block">
            <h2>Dados do estabelecimento</h2>
            <div class="field-grid">
              <label>
                Nome do estabelecimento
                <input type="text" [(ngModel)]="form.nomeEstabelecimento" name="nomeEstabelecimento" />
              </label>
              <label>
                CNPJ ou CPF
                <input type="text" [(ngModel)]="form.documento" name="documento" (ngModelChange)="formatarDocumento($event)" maxlength="18" />
              </label>
              <label>
                Tipo de negócio
                <select [(ngModel)]="form.tipoNegocio" name="tipoNegocio">
                  <option *ngFor="let tipo of tiposNegocio" [value]="tipo">{{ tipo }}</option>
                </select>
              </label>
              <label>
                Endereço completo
                <input type="text" [(ngModel)]="form.endereco" name="endereco" />
              </label>
              <label>
                Cidade
                <input type="text" [(ngModel)]="form.cidade" name="cidade" />
              </label>
              <label>
                Estado
                <input type="text" [(ngModel)]="form.estado" name="estado" />
              </label>
              <label>
                CEP
                <input type="text" [(ngModel)]="form.cep" name="cep" (ngModelChange)="formatarCepCadastro($event)" maxlength="9" inputmode="numeric" />
              </label>
            </div>
          </section>

          <section class="section-block">
            <h2>Dados visuais</h2>
            <div class="field-grid">
              <label>
                Upload de logo
                <input type="file" accept="image/*" (change)="onLogoChange($event)" />
              </label>
              <label>
                Upload de banner
                <input type="file" accept="image/*" (change)="onBannerChange($event)" />
              </label>
              <label>
                Cor principal da loja
                <input type="color" [(ngModel)]="form.corPrincipal" name="corPrincipal" />
              </label>
            </div>

            <div class="preview-grid">
              <div class="preview-card">
                <span>Logo</span>
                <div class="preview-image" *ngIf="form.logoUrl" [style.background-image]="'url(' + form.logoUrl + ')'">
                </div>
                <div class="preview-empty" *ngIf="!form.logoUrl">Sem logo selecionada</div>
              </div>
              <div class="preview-card">
                <span>Banner</span>
                <div class="preview-image" *ngIf="form.bannerUrl" [style.background-image]="'url(' + form.bannerUrl + ')'">
                </div>
                <div class="preview-empty" *ngIf="!form.bannerUrl">Sem banner selecionado</div>
              </div>
            </div>
          </section>

          <div *ngIf="erro" class="alert error">{{ erro }}</div>
          <div *ngIf="sucesso" class="alert success">{{ sucesso }}</div>

          <button class="btn primary full" type="submit" [disabled]="carregando">
            {{ carregando ? 'Enviando...' : 'Enviar cadastro' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styleUrl: './cadastro-estabelecimento.component.scss'
})
export class CadastroEstabelecimentoComponent {
  readonly router = inject(Router);
  private readonly ui = inject(UiService);
  private readonly estabelecimentoService = inject(EstabelecimentoService);

  tiposNegocio: TipoNegocio[] = [
    'Quiosque',
    'Lanchonete',
    'Açaíteria',
    'Hamburgueria',
    'Restaurante',
    'Sorveteria',
    'Outro'
  ];

  form: CadastroEstabelecimentoDto & { confirmarSenha: string } = {
    nomeResponsavel: '',
    email: '',
    senha: '',
    confirmarSenha: '',
    telefone: '',
    nomeEstabelecimento: '',
    documento: '',
    tipoNegocio: 'Quiosque',
    endereco: '',
    cidade: '',
    estado: '',
    cep: '',
    logoUrl: '',
    bannerUrl: '',
    corPrincipal: '#ff6b6b',
    status: 'Pendente'
  };

  carregando = false;
  erro = '';
  sucesso = '';

  async enviarCadastro(): Promise<void> {
    this.erro = '';
    this.sucesso = '';

    const mensagem = this.validarCampos();
    if (mensagem) {
      this.erro = mensagem;
      return;
    }

    this.carregando = true;

    try {
      const payload: CadastroEstabelecimentoDto = {
        nomeResponsavel: this.form.nomeResponsavel,
        email: this.form.email,
        senha: this.form.senha,
        telefone: this.form.telefone,
        nomeEstabelecimento: this.form.nomeEstabelecimento,
        documento: this.form.documento,
        tipoNegocio: this.form.tipoNegocio,
        endereco: this.form.endereco,
        cidade: this.form.cidade,
        estado: this.form.estado,
        cep: this.form.cep,
        logoUrl: this.form.logoUrl,
        bannerUrl: this.form.bannerUrl,
        logoFile: this.form.logoFile,
        bannerFile: this.form.bannerFile,
        corPrincipal: this.form.corPrincipal,
        status: 'Pendente'
      };

      await this.estabelecimentoService.cadastrarEstabelecimento(payload);
      this.sucesso = 'Cadastro enviado com sucesso. Aguarde aprovação do administrador.';
      setTimeout(() => this.router.navigate(['/login']), 1200);
    } catch {
      this.erro = 'Não foi possível enviar o cadastro. Tente novamente mais tarde.';
    } finally {
      this.carregando = false;
    }
  }

  private validarCampos(): string | null {
    if (!this.form.nomeResponsavel.trim()) return 'Nome do responsável é obrigatório.';
    if (!this.form.email.trim()) return 'E-mail é obrigatório.';
    if (!this.form.senha.trim()) return 'Senha é obrigatória.';
    if (!this.form.confirmarSenha.trim()) return 'Confirme a senha.';
    if (this.form.senha !== this.form.confirmarSenha) return 'As senhas não coincidem.';
    if (!this.form.telefone.trim()) return 'Telefone/WhatsApp é obrigatório.';
    if (!this.form.nomeEstabelecimento.trim()) return 'Nome do estabelecimento é obrigatório.';
    if (!this.form.documento.trim()) return 'CNPJ ou CPF é obrigatório.';
    if (!this.form.endereco.trim()) return 'Endereço completo é obrigatório.';
    if (!this.form.cidade.trim()) return 'Cidade é obrigatória.';
    if (!this.form.estado.trim()) return 'Estado é obrigatório.';
    if (!this.form.cep.trim()) return 'CEP é obrigatório.';
    if (!emailValido(this.form.email)) return 'Informe um e-mail valido.';
    if (!cpfOuCnpjValido(this.form.documento)) return 'Informe um CNPJ ou CPF valido.';
    if (!enderecoMinimoValido(this.form.endereco)) return 'Informe um endereco com rua e numero.';
    if (!cepValido(this.form.cep)) return 'Informe um CEP valido.';
    return null;
  }

  normalizarEmail(): void {
    this.form.email = this.form.email.trim().toLowerCase();
  }

  formatarDocumento(valor: string): void {
    this.form.documento = formatarCpfCnpj(valor);
  }

  formatarCepCadastro(valor: string): void {
    this.form.cep = formatarCep(valor);
  }

  async onLogoChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.form.logoFile = input.files[0];
    this.form.logoUrl = await this.readFileAsDataUrl(input.files[0]);
  }

  async onBannerChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.form.bannerFile = input.files[0];
    this.form.bannerUrl = await this.readFileAsDataUrl(input.files[0]);
  }

  private readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject('Falha ao ler arquivo');
      reader.readAsDataURL(file);
    });
  }
}
