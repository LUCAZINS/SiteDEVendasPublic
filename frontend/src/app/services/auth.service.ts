import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, TimeoutError, firstValueFrom, timeout } from 'rxjs';
import { Router } from '@angular/router';
import { LoginResponse, TipoAcesso } from '../models';
import { UiService } from './ui.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  private readonly apiBase = 'http://localhost:5294/api';
  private readonly requestTimeoutMs = 10000;
  private sessao$ = new BehaviorSubject<LoginResponse | null>(null);
  private token$ = new BehaviorSubject<string | null>(null);

  getSessao$(): Observable<LoginResponse | null> {
    return this.sessao$.asObservable();
  }

  getToken$(): Observable<string | null> {
    return this.token$.asObservable();
  }

  getSessao(): LoginResponse | null {
    return this.sessao$.value;
  }

  getToken(): string | null {
    return this.token$.value;
  }

  isAdmin(): boolean {
    const sessao = this.getSessao();
    return sessao?.tipoAcesso === 'Admin';
  }

  isDev(): boolean {
    const sessao = this.getSessao();
    return sessao?.tipoAcesso === 'Dev';
  }

  isEstabelecimento(): boolean {
    const sessao = this.getSessao();
    return sessao?.tipoAcesso === 'Estabelecimento';
  }

  async login(email: string, senha: string): Promise<void> {
    try {
      const resposta = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.apiBase}/auth/login`, {
          email,
          senha
        }).pipe(timeout(this.requestTimeoutMs))
      );

      this.setSessao(resposta);
      this.redirectBasedOnPerfil(resposta);
      this.ui.mostrarToast(resposta.mensagem, 'sucesso');
    } catch (error: any) {
      this.handleLoginError(error);
      throw error;
    }
  }

  async loginGoogle(token: string): Promise<void> {
    try {
      const resposta = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.apiBase}/auth/google`, {
          token
        }).pipe(timeout(this.requestTimeoutMs))
      );

      this.setSessao(resposta);
      this.redirectBasedOnPerfil(resposta);
      this.ui.mostrarToast(resposta.mensagem, 'sucesso');
    } catch (error: any) {
      this.handleLoginError(error);
      throw error;
    }
  }

  async loginDev(email: string, senha: string): Promise<void> {
    try {
      const resposta = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.apiBase}/auth/dev-login`, {
          email,
          senha
        }).pipe(timeout(this.requestTimeoutMs))
      );

      this.setSessao(resposta);
      this.redirectBasedOnPerfil(resposta);
      this.ui.mostrarToast(resposta.mensagem, 'sucesso');
    } catch (error: any) {
      this.handleLoginError(error);
      throw error;
    }
  }

  logout(): void {
    this.sessao$.next(null);
    this.token$.next(null);
    localStorage.removeItem('quiosque-session');
    localStorage.removeItem('quiosque-token');
    this.router.navigate(['/login']);
  }

  private setSessao(sessao: LoginResponse): void {
    this.sessao$.next(sessao);
    localStorage.setItem('quiosque-session', JSON.stringify(sessao));
    // Assumindo que o token vem na resposta ou é gerado
    // Por enquanto, sem token JWT, mas preparado para adicionar
  }

  private redirectBasedOnPerfil(sessao: LoginResponse): void {
    if (sessao.tipoAcesso === 'Dev') {
      this.router.navigate(['/dev']);
    } else if (sessao.tipoAcesso === 'Admin') {
      this.router.navigate(['/admin']);
    } else if (sessao.tipoAcesso === 'Estabelecimento') {
      if (sessao.podeAcessarPainel) {
        if (sessao.estabelecimentoId) {
          this.router.navigate([`/${sessao.estabelecimentoId}/PainelEstabelecimento/dashboard`]);
        } else {
          this.router.navigate(['/login']);
        }
      } else {
        this.router.navigate(['/login']);
        this.ui.mostrarToast(this.getStatusMessage(sessao.statusEstabelecimento || undefined), 'aviso');
      }
    }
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

  private handleLoginError(error: HttpErrorResponse): void {
    let mensagem = 'Erro ao fazer login';
    if (error instanceof TimeoutError) {
      mensagem = 'O servidor demorou para responder. Tente novamente.';
    } else if (error.status === 401) {
      mensagem = 'Credenciais inválidas';
    } else if (error.status === 403) {
      mensagem = 'Acesso não autorizado';
    } else if (error.error?.mensagem) {
      mensagem = error.error.mensagem;
    }
    this.ui.mostrarToast(mensagem, 'erro');
  }

  restaurarSessao(): void {
    const sessaoSalva = localStorage.getItem('quiosque-session');
    if (sessaoSalva) {
      try {
        const sessao = JSON.parse(sessaoSalva) as LoginResponse;
        this.sessao$.next(sessao);
      } catch (error) {
        console.error('Erro ao restaurar sessão:', error);
        this.logout();
      }
    }
  }
}
