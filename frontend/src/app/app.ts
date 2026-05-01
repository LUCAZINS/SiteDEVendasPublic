import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { UiService } from './services/ui.service';
import { AuthService } from './services/auth.service';
import { EstabelecimentoService } from './services/estabelecimento.service';
import { PedidosService } from './services/pedidos.service';
import { SidebarComponent, TopbarComponent, ToastComponent, ModalComponent } from './components';
import { LoginResponse, Estabelecimento, StatusLoja } from './models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    TopbarComponent,
    ToastComponent,
    ModalComponent
  ],
  template: `
    <!-- Auth Pages -->
    <ng-container *ngIf="!sessao || rotaClienteAtual()">
      <router-outlet></router-outlet>
    </ng-container>

    <!-- Admin Layout -->
    <ng-container *ngIf="sessao && isAdmin && !rotaClienteAtual()">
      <div class="admin-layout">
        <header class="admin-header">
          <h1>Admin Master - Quiosque Control</h1>
          <button class="logout-btn" (click)="logout()">Sair</button>
        </header>
        <main class="admin-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </ng-container>

    <!-- Dev Layout -->
    <ng-container *ngIf="sessao && isDev && !rotaClienteAtual()">
      <div class="dev-layout">
        <aside class="dev-rail">
          <div class="dev-brand">
            <span class="dev-badge">DEV</span>
            <div>
              <h1>Quiosque Dev Center</h1>
              <p>Ambiente administrativo de suporte</p>
            </div>
          </div>

          <div class="dev-user">
            <span class="dev-avatar">{{ sessao.nome.charAt(0).toUpperCase() }}</span>
            <div>
              <strong>{{ sessao.nome }}</strong>
              <p>{{ sessao.email }}</p>
            </div>
          </div>

          <div class="dev-shortcuts">
            <button type="button" (click)="irPara('/dev')">Painel DEV</button>
            <button type="button" (click)="irPara('/dev/estabelecimentos')">Estabelecimentos</button>
            <button type="button" (click)="irPara('/admin/estabelecimentos')">Admin legado</button>
          </div>

          <button class="logout-btn dev-logout" (click)="logout()">Sair</button>
        </aside>

        <main class="dev-shell">
          <header class="dev-header">
            <div>
              <p class="eyebrow">Conta Dev</p>
              <h2>Ferramentas de operação e supervisão</h2>
            </div>
            <div class="dev-status">Acesso total ao painel</div>
          </header>

          <section class="dev-content">
            <router-outlet></router-outlet>
          </section>
        </main>
      </div>
    </ng-container>

    <!-- Estabelecimento Layout -->
    <ng-container *ngIf="sessao && isEstabelecimento && !rotaClienteAtual()">
      <div class="app-layout">
        <!-- Sidebar -->
        <app-sidebar
          [collapsed]="sidebarCollapsed"
          [rotaBase]="rotaBaseEstabelecimento"
          (onToggle)="toggleSidebar()"
          (onLogout)="logout()"
        ></app-sidebar>

        <!-- Main Content -->
        <main class="main-content" [class.sidebar-collapsed]="sidebarCollapsed">
          <!-- Topbar -->
          <app-topbar
            [estabelecimento]="estabelecimentoData"
            [sessao]="sessao"
            [statusLoja]="statusLoja"
            [tema]="tema"
            [notificacoes]="notificacoes"
            (onNotificacoes)="mostrarNotificacoes()"
            (onTema)="alternarTema()"
          ></app-topbar>

          <!-- Router Outlet -->
          <div class="page-content">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>

      <!-- Toast Notifications -->
      <app-toast
        [toasts]="toasts"
        (onRemover)="ui.removerToast($event)"
      ></app-toast>

      <!-- Modals -->
      <app-modal
        [modals]="modals"
        (onFechar)="ui.fecharModal($event)"
      ></app-modal>
    </ng-container>
  `,
  styleUrl: './app.scss'
})
export class App implements OnInit, OnDestroy {
  readonly ui = inject(UiService);
  private readonly auth = inject(AuthService);
  private readonly estabelecimentoService = inject(EstabelecimentoService);
  private readonly pedidosService = inject(PedidosService);
  private readonly router = inject(Router);
  private destroy$ = new Subject<void>();

  sessao: LoginResponse | null = null;
  estabelecimentoData: Estabelecimento | null = null;
  statusLoja: StatusLoja = 'Fechado';
  tema: 'light' | 'dark' = 'light';
  sidebarCollapsed = false;
  notificacoes = 0;
  toasts: any[] = [];
  modals: any[] = [];

  get rotaBaseEstabelecimento(): string {
    const urlLimpa = this.router.url.split('?')[0].split('#')[0];
    const segmentos = urlLimpa.split('/').filter(Boolean);
    const rotasFixas = new Set(['login', 'admin', 'dev', 'cadastro-estabelecimento']);
    const rotasEstabelecimento = new Set([
      'dashboard',
      'pedidos',
      'produtos',
      'categorias',
      'clientes',
      'perfis',
      'financeiro',
      'relatorios',
      'pagamentos',
      'notas-fiscais',
      'configuracoes'
    ]);

    if (segmentos.length < 3) {
      return '';
    }

    if (
      rotasFixas.has(segmentos[0])
      || !/^\d+$/.test(segmentos[0])
      || segmentos[1] !== 'PainelEstabelecimento'
      || !rotasEstabelecimento.has(segmentos[2])
    ) {
      return '';
    }

    return `/${segmentos[0]}/PainelEstabelecimento`;
  }

  get isAdmin(): boolean {
    return this.auth.isAdmin();
  }

  get isDev(): boolean {
    return this.auth.isDev();
  }

  get isEstabelecimento(): boolean {
    return this.auth.isEstabelecimento();
  }

  ngOnInit(): void {
    // Restaurar tema
    this.tema = (localStorage.getItem('quiosque-theme') as 'light' | 'dark') ?? 'light';
    this.aplicarTema();

    // Restaurar sessão
    this.auth.restaurarSessao();
    this.estabelecimentoService.restaurarSessao();

    // Inscrever em dados
    this.auth.getSessao$().pipe(takeUntil(this.destroy$)).subscribe(sessao => {
      this.sessao = sessao;
      if (!sessao) {
        this.pedidosService.pararMonitoramento();
        return;
      }

      if (sessao.estabelecimentoId && sessao.tipoAcesso === 'Estabelecimento') {
        void (async () => {
          await this.estabelecimentoService.carregarEstabelecimento(sessao.estabelecimentoId!);
          await this.estabelecimentoService.carregarConfiguracao(sessao.estabelecimentoId!);
        })();
        this.pedidosService.iniciarMonitoramento(sessao.estabelecimentoId);
      } else {
        this.pedidosService.pararMonitoramento();
      }
    });

    this.pedidosService.getAguardando$().pipe(takeUntil(this.destroy$)).subscribe(total => {
      this.notificacoes = total;
    });

    this.pedidosService.getNovosPedidos$().pipe(takeUntil(this.destroy$)).subscribe(pedidos => {
      const primeiro = pedidos[0];
      const plural = pedidos.length > 1 ? 's' : '';
      this.ui.mostrarToast(`${pedidos.length} novo${plural} pedido${plural} aguardando aprovação${primeiro?.numero ? ` (${primeiro.numero})` : ''}.`, 'sucesso');
      this.tocarAlertaPedido();
    });

    this.estabelecimentoService.getEstabelecimento$().pipe(takeUntil(this.destroy$)).subscribe(est => {
      this.estabelecimentoData = est;
    });

    this.estabelecimentoService.getStatusLoja$().pipe(takeUntil(this.destroy$)).subscribe(status => {
      this.statusLoja = status;
    });

    this.ui.getToasts$().pipe(takeUntil(this.destroy$)).subscribe(toasts => {
      this.toasts = toasts;
    });

    this.ui.getModals$().pipe(takeUntil(this.destroy$)).subscribe(modals => {
      this.modals = modals;
    });
  }

  ngOnDestroy(): void {
    this.pedidosService.pararMonitoramento();
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleSidebar(): void {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  irPara(caminho: string): void {
    this.router.navigate([caminho]);
  }

  logout(): void {
    this.estabelecimentoService.sair();
    this.auth.logout();
  }

  mostrarNotificacoes(): void {
    if (this.notificacoes <= 0) {
      this.ui.mostrarToast('Nenhum pedido aguardando aprovação no momento.', 'aviso');
      return;
    }

    this.ui.mostrarToast(`Você tem ${this.notificacoes} pedido(s) aguardando aprovação.`, 'aviso');
    const sessao = this.auth.getSessao();
    if (sessao?.estabelecimentoId) {
      this.router.navigate([`/${sessao.estabelecimentoId}/PainelEstabelecimento/pedidos`]);
    }
  }

  alternarTema(): void {
    this.tema = this.tema === 'light' ? 'dark' : 'light';
    localStorage.setItem('quiosque-theme', this.tema);
    this.aplicarTema();
  }

  private aplicarTema(): void {
    document.documentElement.setAttribute('data-theme', this.tema);
  }

  private tocarAlertaPedido(): void {
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=');
      void audio.play();
    } catch {}
  }

  rotaClienteAtual(): boolean {
    const segmentos = this.router.url.split('?')[0].split('#')[0].split('/').filter(Boolean);
    if (segmentos.length !== 2) return false;

    const rotasReservadas = new Set([
      'login',
      'cadastro-estabelecimento',
      'admin',
      'dev',
      'dashboard',
      'pedidos',
      'produtos',
      'categorias',
      'clientes',
      'perfis',
      'financeiro',
      'relatorios',
      'pagamentos',
      'notas-fiscais',
      'configuracoes'
    ]);

    return /^\d+$/.test(segmentos[0])
      && segmentos[1].toLowerCase() === 'paineldocliente'
      && !rotasReservadas.has(segmentos[0]);
  }
}
