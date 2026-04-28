import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { Produto, Categoria, Cliente, DashboardMetricas, VendasPorPeriodo, ProdutoMaisVendido } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProdutosService {
  private produtos$ = new BehaviorSubject<Produto[]>([]);

  constructor() {
    this.produtos$.next([]);
  }

  getProdutos$(): Observable<Produto[]> {
    return this.produtos$.asObservable();
  }

  async carregarProdutos(estabelecimentoId: number): Promise<void> {
    // TODO: GET /api/Produto/estabelecimento/{id}
    this.produtos$.next([]);
  }

  async adicionarProduto(produto: Produto): Promise<void> {
    // TODO: POST /api/Produto
    const produtos = this.produtos$.value;
    produto.id = Math.max(...produtos.map(p => p.id), 0) + 1;
    this.produtos$.next([...produtos, produto]);
  }

  async atualizarProduto(produto: Produto): Promise<void> {
    // TODO: PUT /api/Produto/{id}
    const produtos = this.produtos$.value.map(p => p.id === produto.id ? produto : p);
    this.produtos$.next(produtos);
  }

  async deletarProduto(id: number): Promise<void> {
    // TODO: DELETE /api/Produto/{id}
    const produtos = this.produtos$.value.filter(p => p.id !== id);
    this.produtos$.next(produtos);
  }

}

@Injectable({
  providedIn: 'root'
})
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'http://localhost:5294/api';
  private categorias$ = new BehaviorSubject<Categoria[]>([]);
  private carregandoCategorias$ = new BehaviorSubject<boolean>(false);

  constructor() {
    this.categorias$.next([]);
  }

  getCategorias$(): Observable<Categoria[]> {
    return this.categorias$.asObservable();
  }

  getCarregandoCategorias$(): Observable<boolean> {
    return this.carregandoCategorias$.asObservable();
  }

  async carregarCategorias(estabelecimentoId: number): Promise<void> {
    this.carregandoCategorias$.next(true);
    try {
      const response = await firstValueFrom(
        this.http.get<Categoria[]>(`${this.apiBase}/Categoria?estabelecimentoId=${estabelecimentoId}`)
      );
      this.categorias$.next(response || []);
    } catch (err) {
      console.error('Erro ao buscar categorias:', err);
      this.categorias$.next([]);
      throw err;
    } finally {
      this.carregandoCategorias$.next(false);
    }
  }

  async adicionarCategoria(payload: { estabelecimentoId: number; nome: string; imagem?: File | null }): Promise<void> {
    const formData = new FormData();
    formData.append('EstabelecimentoId', String(payload.estabelecimentoId));
    formData.append('Nome', payload.nome);

    if (payload.imagem) {
      formData.append('Imagem', payload.imagem);
    }

    const categoria = await firstValueFrom(
      this.http.post<Categoria>(`${this.apiBase}/Categoria`, formData)
    );

    const categorias = this.categorias$.value;
    this.categorias$.next([...categorias, categoria]);
  }

  async atualizarCategoria(payload: { id: number; estabelecimentoId: number; nome: string; imagem?: File | null }): Promise<void> {
    const formData = new FormData();
    formData.append('EstabelecimentoId', String(payload.estabelecimentoId));
    formData.append('Nome', payload.nome);

    if (payload.imagem) {
      formData.append('Imagem', payload.imagem);
    }

    const categoriaAtualizada = await firstValueFrom(
      this.http.put<Categoria>(`${this.apiBase}/Categoria/${payload.id}`, formData)
    );

    const categorias = this.categorias$.value.map(c => c.id === payload.id ? categoriaAtualizada : c);
    this.categorias$.next(categorias);
  }

  async deletarCategoria(id: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiBase}/Categoria/${id}`)
    );

    const categorias = this.categorias$.value.filter(c => c.id !== id);
    this.categorias$.next(categorias);
  }

  async reordenarCategorias(categorias: Categoria[]): Promise<void> {
    // TODO: POST /api/Categoria/reordenar
    this.categorias$.next(categorias);
  }

}

@Injectable({
  providedIn: 'root'
})
export class ClientesService {
  private clientes$ = new BehaviorSubject<Cliente[]>([]);

  constructor() {
    this.clientes$.next([]);
  }

  getClientes$(): Observable<Cliente[]> {
    return this.clientes$.asObservable();
  }

  async carregarClientes(estabelecimentoId: number): Promise<void> {
    // TODO: GET /api/Cliente/estabelecimento/{id}
    this.clientes$.next([]);
  }
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private metricas$ = new BehaviorSubject<DashboardMetricas | null>(null);
  private vendasPorPeriodo$ = new BehaviorSubject<VendasPorPeriodo[]>([]);
  private produtosMaisVendidos$ = new BehaviorSubject<ProdutoMaisVendido[]>([]);

  constructor() {
    this.inicializarMockData();
  }

  getMetricas$(): Observable<DashboardMetricas | null> {
    return this.metricas$.asObservable();
  }

  getVendasPorPeriodo$(): Observable<VendasPorPeriodo[]> {
    return this.vendasPorPeriodo$.asObservable();
  }

  getProdutosMaisVendidos$(): Observable<ProdutoMaisVendido[]> {
    return this.produtosMaisVendidos$.asObservable();
  }

  async carregarMetricas(estabelecimentoId: number): Promise<void> {
    // TODO: GET /api/Dashboard/metricas/{id}
    this.inicializarMockData();
  }

  private inicializarMockData(): void {
    const metricas: DashboardMetricas = {
      vendasDia: 2847.30,
      pedidosHoje: 14,
      pedidosPendentes: 3,
      pedidosAguardandoAprovacao: 1,
      ticketMedio: 203.38,
      produtosVendidos: 67,
      clientesNovos: 2,
      faturamentoMensal: 52340.80,
      lucroEstimado: 18500.40
    };

    const vendas: VendasPorPeriodo[] = [
      { data: '2026-04-20', valor: 2100.50, quantidade: 10 },
      { data: '2026-04-21', valor: 2450.75, quantidade: 12 },
      { data: '2026-04-22', valor: 1890.00, quantidade: 8 },
      { data: '2026-04-23', valor: 3200.20, quantidade: 15 },
      { data: '2026-04-24', valor: 2560.40, quantidade: 13 },
      { data: '2026-04-25', valor: 3850.90, quantidade: 18 },
      { data: '2026-04-26', valor: 2847.30, quantidade: 14 }
    ];

    const produtos: ProdutoMaisVendido[] = [
      { produtoId: 1, nome: 'X-Burger', quantidade: 28, valor: 725.20 },
      { produtoId: 5, nome: 'Refrigerante', quantidade: 45, valor: 400.50 },
      { produtoId: 2, nome: 'Pastel de Queijo', quantidade: 22, valor: 283.80 },
      { produtoId: 3, nome: 'Coxinha', quantidade: 38, valor: 247.00 },
      { produtoId: 4, nome: 'Cachorro Quente', quantidade: 18, valor: 333.00 }
    ];

    this.metricas$.next(metricas);
    this.vendasPorPeriodo$.next(vendas);
    this.produtosMaisVendidos$.next(produtos);
  }
}
