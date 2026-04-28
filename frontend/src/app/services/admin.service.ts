import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { UiService } from './ui.service';
import { AdminDashboard, EstabelecimentoAdmin } from '../models';

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly ui = inject(UiService);

  private readonly apiBase = 'http://localhost:5294/api';
  private dashboard$ = new BehaviorSubject<AdminDashboard | null>(null);
  private estabelecimentos$ = new BehaviorSubject<EstabelecimentoAdmin[]>([]);

  getDashboard$(): Observable<AdminDashboard | null> {
    return this.dashboard$.asObservable();
  }

  getEstabelecimentos$(): Observable<EstabelecimentoAdmin[]> {
    return this.estabelecimentos$.asObservable();
  }

  async carregarDashboard(adminEmail: string): Promise<void> {
    try {
      // TODO: implementar endpoint GET /api/admin/dashboard
      // Por enquanto, calcular baseado nos estabelecimentos
      const estabelecimentos = await this.carregarEstabelecimentos(adminEmail);
      const dashboard: AdminDashboard = {
        totalEstabelecimentos: estabelecimentos.length,
        ativos: estabelecimentos.filter(e => e.status === 'Aprovado').length,
        pendentes: estabelecimentos.filter(e => e.status === 'Pendente').length,
        bloqueados: estabelecimentos.filter(e => e.status === 'Bloqueado').length,
        suspensos: estabelecimentos.filter(e => e.status === 'Suspenso').length,
        inativos: estabelecimentos.filter(e => e.status === 'Inativo').length,
        receitaMensal: 0, // TODO: calcular receita
        totalPedidos: 0 // TODO: calcular pedidos
      };
      this.dashboard$.next(dashboard);
    } catch (error: any) {
      console.error('Erro ao carregar dashboard admin:', error);
    }
  }

  async carregarEstabelecimentos(adminEmail: string | null | undefined): Promise<EstabelecimentoAdmin[]> {
    try {
      const email = adminEmail || 'lv998393623@gmail.com';
      const response = await firstValueFrom(
        this.http.get<EstabelecimentoAdmin[]>(`${this.apiBase}/admin/estabelecimentos?adminEmail=${encodeURIComponent(email)}`)
      );
      this.estabelecimentos$.next(response);
      return response;
    } catch (error: any) {
      console.error('Erro ao carregar estabelecimentos:', error);
      throw error;
    }
  }

  async alterarStatus(id: number, status: string, adminEmail: string): Promise<void> {
    try {
      const formData = new FormData();
      formData.append('status', status);
      formData.append('adminEmail', adminEmail);

      await firstValueFrom(
        this.http.put(`${this.apiBase}/admin/estabelecimentos/${id}/status`, formData)
      );
      this.ui.mostrarToast('Status alterado com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao alterar status', 'erro');
      throw error;
    }
  }

  async atualizarEstabelecimento(id: number, dados: any, adminEmail: string): Promise<void> {
    try {
      const formData = new FormData();
      Object.keys(dados).forEach(key => {
        if (dados[key] != null) {
          formData.append(key, dados[key]);
        }
      });
      formData.append('adminEmail', adminEmail);

      await firstValueFrom(
        this.http.put(`${this.apiBase}/admin/estabelecimentos/${id}`, formData)
      );
      this.ui.mostrarToast('Estabelecimento atualizado!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao atualizar estabelecimento', 'erro');
      throw error;
    }
  }

  async deletarEstabelecimento(id: number, adminEmail: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiBase}/admin/estabelecimentos/${id}?adminEmail=${encodeURIComponent(adminEmail)}`)
      );
      this.ui.mostrarToast('Estabelecimento deletado!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao deletar estabelecimento', 'erro');
      throw error;
    }
  }
}
