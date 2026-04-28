import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { Pedido, StatusPedido } from '../models';

@Injectable({
  providedIn: 'root'
})
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'http://localhost:5294/api';

  private pedidos$ = new BehaviorSubject<Pedido[]>([]);
  private pedidoSelecionado$ = new BehaviorSubject<Pedido | null>(null);

  constructor() {
    this.pedidos$.next([]);
  }

  getPedidos$(): Observable<Pedido[]> {
    return this.pedidos$.asObservable();
  }

  getPedidoSelecionado$(): Observable<Pedido | null> {
    return this.pedidoSelecionado$.asObservable();
  }

  async carregarPedidos(estabelecimentoId: number): Promise<void> {
    try {
      // TODO: criar endpoint GET /api/Pedido/estabelecimento/{id}
      this.pedidos$.next([]);
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
    }
  }

  async filtrarPor(status: StatusPedido | 'Todos', estabelecimentoId: number): Promise<void> {
    try {
      if (status === 'Todos') {
        this.carregarPedidos(estabelecimentoId);
      } else {
        // TODO: criar endpoint GET /api/Pedido/estabelecimento/{id}/status/{status}
        const filtered = this.pedidos$.value.filter(p => p.status === status);
        this.pedidos$.next(filtered);
      }
    } catch (error) {
      console.error('Erro ao filtrar pedidos:', error);
    }
  }

  async aceitarPedido(pedidoId: number): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Pedido/{id}/aceitar
      const pedidos = this.pedidos$.value.map(p =>
        p.id === pedidoId ? { ...p, status: 'Pendente' as StatusPedido } : p
      );
      this.pedidos$.next(pedidos);
    } catch (error) {
      console.error('Erro ao aceitar pedido:', error);
    }
  }

  async recusarPedido(pedidoId: number, motivo?: string): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Pedido/{id}/recusar
      const pedidos = this.pedidos$.value.map(p =>
        p.id === pedidoId ? { ...p, status: 'Recusado' as StatusPedido } : p
      );
      this.pedidos$.next(pedidos);
    } catch (error) {
      console.error('Erro ao recusar pedido:', error);
    }
  }

  async atualizarStatus(pedidoId: number, novoStatus: StatusPedido): Promise<void> {
    try {
      // TODO: criar endpoint PUT /api/Pedido/{id}/status
      const pedidos = this.pedidos$.value.map(p =>
        p.id === pedidoId ? { ...p, status: novoStatus } : p
      );
      this.pedidos$.next(pedidos);
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  }

  selecionarPedido(pedido: Pedido): void {
    this.pedidoSelecionado$.next(pedido);
  }

}
