import { Injectable, inject } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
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

  canActivate(): boolean {
    const sessao = this.auth.getSessao();
    if (this.auth.isEstabelecimento() && sessao?.podeAcessarPainel) {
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
