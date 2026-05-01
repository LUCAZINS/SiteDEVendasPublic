import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, firstValueFrom } from 'rxjs';
import { Pedido, StatusPedido } from '../models';

@Injectable({
  providedIn: 'root'
})
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'http://localhost:5294/api';

  private pedidos$ = new BehaviorSubject<Pedido[]>([]);
  private pedidoSelecionado$ = new BehaviorSubject<Pedido | null>(null);
  private aguardando$ = new BehaviorSubject<number>(0);
  private novosPedidos$ = new Subject<Pedido[]>();
  private monitorTimer: ReturnType<typeof setInterval> | null = null;
  private monitorEstabelecimentoId = 0;
  private carregandoMonitor = false;
  private primeiraCargaMonitor = true;
  private pedidosConhecidos = new Set<number>();

  constructor() {
    this.pedidos$.next([]);
  }

  getPedidos$(): Observable<Pedido[]> {
    return this.pedidos$.asObservable();
  }

  getPedidoSelecionado$(): Observable<Pedido | null> {
    return this.pedidoSelecionado$.asObservable();
  }

  getAguardando$(): Observable<number> {
    return this.aguardando$.asObservable();
  }

  getNovosPedidos$(): Observable<Pedido[]> {
    return this.novosPedidos$.asObservable();
  }

  iniciarMonitoramento(estabelecimentoId: number): void {
    if (estabelecimentoId <= 0) return;

    if (this.monitorTimer && this.monitorEstabelecimentoId === estabelecimentoId) {
      return;
    }

    this.pararMonitoramento();
    this.monitorEstabelecimentoId = estabelecimentoId;
    this.primeiraCargaMonitor = true;
    this.pedidosConhecidos.clear();

    void this.carregarPedidosMonitorado();
    this.monitorTimer = setInterval(() => {
      void this.carregarPedidosMonitorado();
    }, 3000);
  }

  pararMonitoramento(): void {
    if (this.monitorTimer) {
      clearInterval(this.monitorTimer);
    }

    this.monitorTimer = null;
    this.monitorEstabelecimentoId = 0;
    this.carregandoMonitor = false;
    this.primeiraCargaMonitor = true;
    this.pedidosConhecidos.clear();
    this.aguardando$.next(0);
  }

  async carregarPedidos(estabelecimentoId: number): Promise<Pedido[]> {
    try {
      const pedidos = await firstValueFrom(
        this.http.get<Pedido[]>(`${this.apiBase}/Pedido/estabelecimento/${estabelecimentoId}`)
      );
      const lista = pedidos ?? [];
      this.publicarPedidos(lista, false);
      return lista;
    } catch (error) {
      console.error('Erro ao carregar pedidos:', error);
      return [];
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
      const pedidoAtual = this.pedidos$.value.find(p => p.id === pedidoId);
      if (!pedidoAtual) return;

      const atualizado = await firstValueFrom(
        this.http.post<Pedido>(`${this.apiBase}/Pedido/${pedidoId}/aprovar`, {
          estabelecimentoId: pedidoAtual.estabelecimentoId,
          taxaEntrega: pedidoAtual.taxaEntrega,
          estimadoEmMinutos: pedidoAtual.estimadoEmMinutos
        })
      );
      this.substituirPedido(atualizado);
    } catch (error) {
      console.error('Erro ao aceitar pedido:', error);
    }
  }

  async recusarPedido(pedidoId: number, motivo?: string): Promise<void> {
    try {
      const pedidoAtual = this.pedidos$.value.find(p => p.id === pedidoId);
      if (!pedidoAtual) return;

      const atualizado = await firstValueFrom(
        this.http.post<Pedido>(`${this.apiBase}/Pedido/${pedidoId}/recusar`, {
          estabelecimentoId: pedidoAtual.estabelecimentoId,
          motivoRecusa: motivo
        })
      );
      this.substituirPedido(atualizado);
    } catch (error) {
      console.error('Erro ao recusar pedido:', error);
    }
  }

  async atualizarStatus(pedidoId: number, novoStatus: StatusPedido): Promise<void> {
    try {
      const pedidoAtual = this.pedidos$.value.find(p => p.id === pedidoId);
      if (!pedidoAtual) return;

      const atualizado = await firstValueFrom(
        this.http.put<Pedido>(`${this.apiBase}/Pedido/${pedidoId}/status`, {
          estabelecimentoId: pedidoAtual.estabelecimentoId,
          status: novoStatus
        })
      );
      this.substituirPedido(atualizado);
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  }

  selecionarPedido(pedido: Pedido): void {
    this.pedidoSelecionado$.next(pedido);
  }

  async atualizarAjustesPedido(pedido: Pedido): Promise<void> {
    const atualizado = await firstValueFrom(
      this.http.post<Pedido>(`${this.apiBase}/Pedido/${pedido.id}/aprovar`, {
        estabelecimentoId: pedido.estabelecimentoId,
        taxaEntrega: pedido.taxaEntrega,
        estimadoEmMinutos: pedido.estimadoEmMinutos
      })
    );
    this.substituirPedido(atualizado);
  }

  private substituirPedido(pedido: Pedido): void {
    this.publicarPedidos(this.pedidos$.value.map(p => p.id === pedido.id ? pedido : p), false);
  }

  private async carregarPedidosMonitorado(): Promise<void> {
    if (this.carregandoMonitor || this.monitorEstabelecimentoId <= 0) {
      return;
    }

    this.carregandoMonitor = true;
    try {
      const pedidos = await firstValueFrom(
        this.http.get<Pedido[]>(`${this.apiBase}/Pedido/estabelecimento/${this.monitorEstabelecimentoId}`)
      );
      this.publicarPedidos(pedidos ?? [], true);
    } catch (error) {
      console.error('Erro ao monitorar pedidos:', error);
    } finally {
      this.carregandoMonitor = false;
    }
  }

  private publicarPedidos(pedidos: Pedido[], monitorado: boolean): void {
    this.pedidos$.next(pedidos);
    this.aguardando$.next(pedidos.filter(p => p.status === 'Aguardando').length);

    if (!monitorado) {
      pedidos.forEach(p => this.pedidosConhecidos.add(p.id));
      return;
    }

    const novos = pedidos.filter(p => p.status === 'Aguardando' && !this.pedidosConhecidos.has(p.id));
    pedidos.forEach(p => this.pedidosConhecidos.add(p.id));

    if (this.primeiraCargaMonitor) {
      this.primeiraCargaMonitor = false;
      return;
    }

    if (novos.length > 0) {
      this.novosPedidos$.next(novos);
    }
  }

}
