import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UiService } from '../services/ui.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  canActivate(): boolean {
    if (this.auth.isAdmin() || this.auth.isDev()) {
      return true;
    }

    this.ui.mostrarToast('Acesso restrito ao administrador', 'erro');
    this.router.navigate(['/login']);
    return false;
  }
}

@Injectable({
  providedIn: 'root'
})
export class DevGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  canActivate(): boolean {
    if (this.auth.isDev()) {
      return true;
    }

    this.ui.mostrarToast('Acesso restrito ao DEV', 'erro');
    this.router.navigate(['/login']);
    return false;
  }
}

@Injectable({
  providedIn: 'root'
})
export class EstabelecimentoGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const sessao = this.auth.getSessao();
    if (this.auth.isEstabelecimento() && sessao?.podeAcessarPainel) {
      const lojaId = Number(route.paramMap.get('lojaId') ?? 0);
      if (lojaId > 0 && lojaId !== sessao.estabelecimentoId) {
        this.ui.mostrarToast('Acesso restrito à loja logada', 'erro');
        this.router.navigate([`/${sessao.estabelecimentoId}/PainelEstabelecimento/dashboard`]);
        return false;
      }

      return true;
    }

    if (sessao?.statusEstabelecimento) {
      this.ui.mostrarToast(this.getStatusMessage(sessao.statusEstabelecimento || undefined), 'aviso');
    } else {
      this.ui.mostrarToast('Acesso não autorizado', 'erro');
    }
    this.router.navigate(['/login']);
    return false;
  }

  private getStatusMessage(status?: string): string {
    switch (status) {
      case 'Pendente': return 'Seu cadastro ainda está aguardando aprovação.';
      case 'Bloqueado': return 'Sua conta foi bloqueada. Entre em contato.';
      case 'Suspenso': return 'Sua assinatura encontra-se suspensa.';
      case 'Inativo': return 'Sua conta está inativa.';
      default: return 'Acesso não autorizado.';
    }
  }
}

@Injectable({
  providedIn: 'root'
})
export class ClienteUrlGuard implements CanActivate {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  canActivate(route: ActivatedRouteSnapshot): boolean {
    this.auth.restaurarSessao();

    const lojaIdParam = String(route.paramMap.get('lojaId') ?? '').toLowerCase();
    const rotasReservadas = new Set([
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

    const sessao = this.auth.getSessao();

    if (rotasReservadas.has(lojaIdParam) || !/^\d+$/.test(lojaIdParam)) {
      if (sessao?.tipoAcesso === 'Estabelecimento' && sessao.estabelecimentoId) {
        this.router.navigate([`/${sessao.estabelecimentoId}/PainelEstabelecimento/dashboard`]);
      } else {
        this.router.navigate(['/login']);
      }
      return false;
    }

    if (sessao?.estabelecimentoId === Number(lojaIdParam)) {
      return true;
    }

    this.ui.mostrarToast('Faça login antes de acessar o cardápio da loja', 'aviso');
    this.router.navigate(['/login']);
    return false;
  }
}
