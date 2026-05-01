import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { UiService } from '../services/ui.service';
import { AuthService } from '../services/auth.service';
import { emailValido } from '../utils/validacao-br';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-container">
      <div class="login-wrapper">
        <div class="login-card">
          <div class="login-header">
            <h1>🏪 Painel do Estabelecimento</h1>
            <p>Gerencie seu negócio em tempo real</p>
          </div>

          <div class="login-form">
            <!-- Email / Senha -->
            <div class="form-section">
              <h3>Login com Email</h3>

              <label class="form-group">
                <span>E-mail</span>
                <input type="email" [(ngModel)]="email" (blur)="normalizarEmail()" placeholder="seu@email.com" />
              </label>

              <label class="form-group">
                <span>Senha</span>
                <input type="password" [(ngModel)]="senha" placeholder="••••••••" />
              </label>

              <button
                class="btn primary full"
                [disabled]="carregando"
                (click)="fazerLogin()"
              >
                {{ carregando ? 'Entrando...' : '🔓 Entrar' }}
              </button>

              <button
                class="btn secondary full"
                [disabled]="carregando"
                (click)="fazerLoginDev()"
              >
                {{ carregando ? 'Validando DEV...' : '🛠️ Entrar como DEV' }}
              </button>
            </div>

            <div class="divider">
              <span>ou</span>
            </div>

            <!-- Google -->
            <div class="form-section">
              <h3>Login com Google</h3>
              <div class="google-button-host" #googleButtonHost></div>
              <button
                class="btn secondary full google-fallback"
                [disabled]="carregando"
                (click)="fazerLoginGoogle()"
              >
                {{ carregando ? 'Abrindo Google...' : '🔐 Continuar com Google' }}
              </button>
              <p class="google-hint">O botão oficial do Google carrega abaixo. Se ele não abrir, o atalho usa o mesmo fluxo.</p>
            </div>

          @if (erro) {
            <div class="alert error">
              ⚠️ {{ erro }}
            </div>
          }

          <div class="auth-links">
            <button type="button" class="link-btn" (click)="router.navigate(['/cadastro-estabelecimento'])">
              Criar conta do estabelecimento
            </button>
            <button type="button" class="link-btn muted" (click)="mostrarEsqueciSenha()">
              Esqueci minha senha
            </button>
          </div>
        </div>

        <div class="login-footer">
          <p>Quiosque Control Center • v1.0</p>
        </div>
      </div>

      <div class="login-bg"></div>
    </div>
  `,
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  readonly router = inject(Router);
  private readonly ui = inject(UiService);

  @ViewChild('googleButtonHost') googleButtonHost?: ElementRef<HTMLDivElement>;

  private readonly googleClientId = '681578151566-u2subimkdlh0fv00jmohaqfpi0doeso1.apps.googleusercontent.com';

  email = '';
  senha = '';
  carregando = false;
  erro = '';
  private googleInitialized = false;

  ngAfterViewInit(): void {
    this.carregarGoogleIdentity();
  }

  ngOnDestroy(): void {
    const script = document.querySelector('script[data-google-gis="true"]');
    if (script) {
      script.remove();
    }
  }

  async fazerLogin(): Promise<void> {
    this.erro = '';
    if (!this.email || !this.senha) {
      this.erro = 'Preencha e-mail e senha';
      return;
    }

    if (!emailValido(this.email)) {
      this.erro = 'Informe um e-mail valido';
      return;
    }

    this.carregando = true;
    try {
      await this.auth.login(this.email, this.senha);
    } catch (error: any) {
      this.erro = error?.error?.mensagem || 'Erro ao fazer login';
    } finally {
      this.carregando = false;
    }
  }

  async fazerLoginGoogle(): Promise<void> {
    if (this.carregando) {
      return;
    }

    const google = (window as any).google;
    if (!google?.accounts?.id) {
      this.erro = 'O login do Google ainda está carregando. Tente novamente em instantes.';
      this.carregarGoogleIdentity();
      return;
    }

    this.erro = '';
    google.accounts.id.prompt();
  }

  async fazerLoginDev(): Promise<void> {
    this.erro = '';
    if (!this.email || !this.senha) {
      this.erro = 'Preencha e-mail e senha';
      return;
    }

    if (!emailValido(this.email)) {
      this.erro = 'Informe um e-mail valido';
      return;
    }

    this.carregando = true;
    try {
      await this.auth.loginDev(this.email, this.senha);
    } catch (error: any) {
      this.erro = error?.error?.mensagem || 'Erro ao fazer login DEV';
    } finally {
      this.carregando = false;
    }
  }

  mostrarEsqueciSenha(): void {
    this.ui.mostrarToast('Esqueci minha senha ainda não está disponível. Em breve terá suporte.', 'info');
  }

  normalizarEmail(): void {
    this.email = this.email.trim().toLowerCase();
  }

  private carregarGoogleIdentity(): void {
    const google = (window as any).google;
    if (google?.accounts?.id && this.googleButtonHost?.nativeElement) {
      this.inicializarGoogle(google);
      return;
    }

    if (document.querySelector('script[data-google-gis="true"]')) {
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset['googleGis'] = 'true';
    script.onload = () => this.inicializarGoogle((window as any).google);
    script.onerror = () => {
      this.erro = 'Falha ao carregar o login do Google.';
    };
    document.head.appendChild(script);
  }

  private inicializarGoogle(google: any): void {
    if (!google?.accounts?.id || !this.googleButtonHost?.nativeElement || this.googleInitialized) {
      return;
    }

    google.accounts.id.initialize({
      client_id: this.googleClientId,
      callback: async (response: any) => {
        if (!response?.credential) {
          this.erro = 'Não foi possível obter o token do Google.';
          return;
        }

        this.carregando = true;
        this.erro = '';
        try {
          await this.auth.loginGoogle(response.credential);
        } catch (error: any) {
          this.erro = error?.error?.mensagem || 'Erro ao fazer login com Google';
        } finally {
          this.carregando = false;
        }
      }
    });

    google.accounts.id.renderButton(this.googleButtonHost.nativeElement, {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      width: 320,
      text: 'signin_with'
    });

    this.googleInitialized = true;
  }
}

