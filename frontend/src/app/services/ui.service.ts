import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Toast {
  id: string;
  mensagem: string;
  tipo: 'sucesso' | 'erro' | 'aviso' | 'info';
  duracao?: number;
}

export interface Modal {
  id: string;
  titulo: string;
  mensagem: string;
  botoes: { texto: string; acao: () => void; tipo?: 'primary' | 'secondary' | 'danger' }[];
  fechar?: () => void;
}

@Injectable({
  providedIn: 'root'
})
export class UiService {
  private toasts$ = new BehaviorSubject<Toast[]>([]);
  private modals$ = new BehaviorSubject<Modal[]>([]);

  getToasts$(): Observable<Toast[]> {
    return this.toasts$.asObservable();
  }

  getModals$(): Observable<Modal[]> {
    return this.modals$.asObservable();
  }

  mostrarToast(
    mensagem: string,
    tipo: 'sucesso' | 'erro' | 'aviso' | 'info' = 'info',
    duracao: number = 3000
  ): void {
    const id = `toast-${Date.now()}-${Math.random()}`;
    const toast: Toast = { id, mensagem, tipo, duracao };

    const toasts = this.toasts$.value;
    this.toasts$.next([...toasts, toast]);

    if (duracao > 0) {
      setTimeout(() => {
        const filtrados = this.toasts$.value.filter(t => t.id !== id);
        this.toasts$.next(filtrados);
      }, duracao);
    }
  }

  removerToast(id: string): void {
    const filtrados = this.toasts$.value.filter(t => t.id !== id);
    this.toasts$.next(filtrados);
  }

  mostrarModal(modal: Modal): void {
    this.modals$.next([...this.modals$.value, modal]);
  }

  private removerModal(id: string): void {
    const filtrados = this.modals$.value.filter(m => m.id !== id);
    this.modals$.next(filtrados);
  }

  fecharModal(id: string): void {
    const modal = this.modals$.value.find(m => m.id === id);
    if (modal?.fechar) {
      modal.fechar();
    }
    this.removerModal(id);
  }

  confirmar(titulo: string, mensagem: string): Promise<boolean> {
    return new Promise(resolve => {
      const id = `modal-confirm-${Date.now()}`;
      let resolvido = false;

      const finalizar = (resultado: boolean): void => {
        if (resolvido) {
          return;
        }
        resolvido = true;
        this.removerModal(id);
        resolve(resultado);
      };

      const modal: Modal = {
        id,
        titulo,
        mensagem,
        botoes: [
          { texto: 'Cancelar', acao: () => {
            finalizar(false);
          }, tipo: 'secondary' },
          { texto: 'Confirmar', acao: () => {
            finalizar(true);
          }, tipo: 'danger' }
        ],
        fechar: () => finalizar(false)
      };
      this.mostrarModal(modal);
    });
  }
}
