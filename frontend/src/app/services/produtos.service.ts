import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { Produto, Categoria, Cliente, DashboardMetricas, VendasPorPeriodo, ProdutoMaisVendido, StatusProduto, TamanhoProduto } from '../models';

@Injectable({
  providedIn: 'root'
})
export class ProdutosService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'http://localhost:5294/api';
  private produtos$ = new BehaviorSubject<Produto[]>([]);

  constructor() {
    this.produtos$.next([]);
  }

  getProdutos$(): Observable<Produto[]> {
    return this.produtos$.asObservable();
  }

  async carregarProdutos(estabelecimentoId: number): Promise<void> {
    const response = await firstValueFrom(
      this.http.get<any[]>(`${this.apiBase}/Produto?estabelecimentoId=${estabelecimentoId}`)
    );

    const produtos = (response || []).map(p => this.mapApiProduto(p));
    this.produtos$.next(produtos);
  }

  async adicionarProduto(payload: {
    estabelecimentoId: number;
    categoriaNome: string;
    nome: string;
    descricao: string;
    precoDeCusto: number;
    precoDeVenda: number;
    quantidade: number;
    estoqueMinimo: number;
    unidadeMedida?: number;
    status?: StatusProduto;
    tamanhos?: TamanhoProduto[];
    imagem?: File | null;
  }): Promise<void> {
    const formData = new FormData();
    formData.append('EstabelecimentoId', String(payload.estabelecimentoId));
    formData.append('Categoria', payload.categoriaNome);
    formData.append('Nome', payload.nome);
    formData.append('Descricao', payload.descricao || '');
    formData.append('PrecoDeCusto', String(payload.precoDeCusto));
    formData.append('PrecoDeVenda', String(payload.precoDeVenda));
    formData.append('Quantidade', String(payload.quantidade));
    formData.append('EstoqueMinimo', String(payload.estoqueMinimo));
    formData.append('UnidadeMedida', String(payload.unidadeMedida ?? 0));
    formData.append('Status', payload.status ?? 'Ativo');
    formData.append('TamanhosJson', JSON.stringify((payload.tamanhos || []).filter(t => (t?.nome || '').trim()).map(t => ({
      Nome: t.nome,
      ConsumoQuantidade: Number(t.consumoQuantidade ?? 0),
      UnidadeMedida: Number(t.unidadeMedida ?? 0),
      PrecoDeVenda: Number(t.precoAdional ?? 0)
    }))));

    if (payload.imagem) {
      formData.append('Imagem', payload.imagem);
    }

    await firstValueFrom(this.http.post(`${this.apiBase}/Produto`, formData));
    await this.carregarProdutos(payload.estabelecimentoId);
  }

  async atualizarProduto(payload: {
    id: number;
    estabelecimentoId: number;
    categoriaNome: string;
    nome: string;
    descricao: string;
    precoDeCusto: number;
    precoDeVenda: number;
    quantidade: number;
    estoqueMinimo: number;
    unidadeMedida?: number;
    status?: StatusProduto;
    tamanhos?: TamanhoProduto[];
    imagem?: File | null;
  }): Promise<void> {
    const formData = new FormData();
    formData.append('EstabelecimentoId', String(payload.estabelecimentoId));
    formData.append('Categoria', payload.categoriaNome);
    formData.append('Nome', payload.nome);
    formData.append('Descricao', payload.descricao || '');
    formData.append('PrecoDeCusto', String(payload.precoDeCusto));
    formData.append('PrecoDeVenda', String(payload.precoDeVenda));
    formData.append('Quantidade', String(payload.quantidade));
    formData.append('EstoqueMinimo', String(payload.estoqueMinimo));
    formData.append('UnidadeMedida', String(payload.unidadeMedida ?? 0));
    formData.append('Status', payload.status ?? 'Ativo');
    formData.append('TamanhosJson', JSON.stringify((payload.tamanhos || []).filter(t => (t?.nome || '').trim()).map(t => ({
      Nome: t.nome,
      ConsumoQuantidade: Number(t.consumoQuantidade ?? 0),
      UnidadeMedida: Number(t.unidadeMedida ?? 0),
      PrecoDeVenda: Number(t.precoAdional ?? 0)
    }))));

    if (payload.imagem) {
      formData.append('Imagem', payload.imagem);
    }

    await firstValueFrom(this.http.put(`${this.apiBase}/Produto/${payload.id}`, formData));

    // Try to fetch the updated product and update local cache so UI refreshes immediately.
    try {
      const updated = await firstValueFrom(this.http.get<any>(`${this.apiBase}/Produto/${payload.id}?estabelecimentoId=${payload.estabelecimentoId}`));
      const mapped = this.mapApiProduto(updated);
      const produtos = this.produtos$.value.map(p => p.id === mapped.id ? mapped : p);
      this.produtos$.next(produtos);
    } catch (err) {
      // Fallback: reload full list if fetching single product fails
      await this.carregarProdutos(payload.estabelecimentoId);
    }
  }

  async deletarProduto(id: number, estabelecimentoId: number): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiBase}/Produto/${id}?estabelecimentoId=${estabelecimentoId}`)
    );

    const produtos = this.produtos$.value.filter(p => p.id !== id);
    this.produtos$.next(produtos);
  }

  async getProdutoById(id: number, estabelecimentoId: number): Promise<Produto> {
    const response = await firstValueFrom(this.http.get<any>(`${this.apiBase}/Produto/${id}?estabelecimentoId=${estabelecimentoId}`));
    return this.mapApiProduto(response);
  }

  private mapApiProduto(produto: any): Produto {
    const precoVenda = Number(produto?.precoDeVenda ?? produto?.preco ?? 0);
    const precoDeCusto = Number(produto?.precoDeCusto ?? 0);
    const quantidade = Number(produto?.quantidade ?? 0);
    const estoqueMinimo = Number(produto?.estoqueMinimo ?? 0);
    const unidadeMedidaRaw = produto?.unidadeMedida;
    let unidadeMedida = 0;
    if (typeof unidadeMedidaRaw === 'number') {
      unidadeMedida = unidadeMedidaRaw;
    } else if (typeof unidadeMedidaRaw === 'string') {
      const u = unidadeMedidaRaw.toLowerCase();
      if (u.includes('quilo')) {
        unidadeMedida = 1;
      } else if (u.includes('litro')) {
        unidadeMedida = 2;
      } else if (u.includes('metro')) {
        unidadeMedida = 3;
      } else {
        unidadeMedida = 0;
      }
    }
    const rawStatus = produto?.status ?? 0;
    let statusProduto: StatusProduto = 'Ativo';
    if (typeof rawStatus === 'number') {
      statusProduto = rawStatus === 0 ? 'Ativo' : 'Desativado';
    } else if (typeof rawStatus === 'string') {
      const s = rawStatus.toLowerCase();
      if (s === 'ativo' || s.startsWith('ativ')) {
        statusProduto = 'Ativo';
      } else {
        statusProduto = 'Desativado';
      }
    }

    return {
      id: Number(produto?.id ?? 0),
      estabelecimentoId: Number(produto?.estabelecimentoId ?? 0),
      categoriaId: 0,
      categoriaNome: String(produto?.categoria ?? produto?.categoriaNome ?? ''),
      nome: String(produto?.nome ?? ''),
      descricao: String(produto?.descricao ?? ''),
      preco: precoVenda,
      precoDeCusto: precoDeCusto,
      quantidade: quantidade,
      estoqueMinimo: estoqueMinimo,
      unidadeMedida: unidadeMedida,
      status: statusProduto,
      ativo: statusProduto === 'Ativo',
      imagem: produto?.imagemUrl ?? produto?.imagem,
      tamanhos: (produto?.tamanhos ?? []).map((t: any) => ({
        id: Number(t?.id ?? 0),
        nome: String(t?.nome ?? ''),
        consumoQuantidade: Number(t?.consumoQuantidade ?? 0),
        unidadeMedida: Number(t?.unidadeMedida ?? 0),
        precoAdional: Number(t?.precoDeVenda ?? 0)
      })),
      criadoEm: new Date(),
      atualizadoEm: new Date()
    };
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
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'http://localhost:5294/api';
  private metricas$ = new BehaviorSubject<DashboardMetricas | null>(null);
  private vendasPorPeriodo$ = new BehaviorSubject<VendasPorPeriodo[]>([]);
  private produtosMaisVendidos$ = new BehaviorSubject<ProdutoMaisVendido[]>([]);

  constructor() {
    // Não inicializar dados mock automaticamente; usar dados reais sempre que possível.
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
    const historico = await firstValueFrom(
      this.http.get<any[]>(`${this.apiBase}/Compra/historico?estabelecimentoId=${estabelecimentoId}`)
    );

    const hoje = new Date();
    const hojeData = hoje.toISOString().slice(0, 10);

    const historicoHoje = (historico || []).filter(item => {
      const dataItem = new Date(item.dataVenda).toISOString().slice(0, 10);
      return dataItem === hojeData;
    });

    const historicoMes = (historico || []).filter(item => {
      const dataItem = new Date(item.dataVenda);
      return dataItem.getMonth() === hoje.getMonth() && dataItem.getFullYear() === hoje.getFullYear();
    });

    const clientesHoje = new Set<number>(historicoHoje.map(item => item.clienteId));
    const clientesAntes = new Set<number>(
      (historico || [])
        .filter(item => new Date(item.dataVenda).toISOString().slice(0, 10) < hojeData)
        .map(item => item.clienteId)
    );

    const vendasDia = historicoHoje.reduce((sum, item) => sum + Number(item.valorUnitario) * Number(item.quantidade), 0);
    const produtosVendidos = historicoHoje.reduce((sum, item) => sum + Number(item.quantidade), 0);
    const faturamentoMensal = historicoMes.reduce((sum, item) => sum + Number(item.valorUnitario) * Number(item.quantidade), 0);
    const lucroEstimado = historicoMes.reduce(
      (sum, item) => sum + (Number(item.valorUnitario) - Number(item.valorCusto)) * Number(item.quantidade),
      0
    );
    const pedidosPendentes = (historico || []).filter(item => item.statusPedido === 'Pendente').length;
    const pedidosAguardandoAprovacao = (historico || []).filter(item => item.statusPedido === 'Aguardando').length;
    const ticketMedio = historicoHoje.length > 0 ? vendasDia / historicoHoje.length : 0;

    const metricas: DashboardMetricas = {
      vendasDia,
      pedidosHoje: historicoHoje.length,
      pedidosPendentes,
      pedidosAguardandoAprovacao,
      ticketMedio,
      produtosVendidos,
      clientesNovos: [...clientesHoje].filter(id => !clientesAntes.has(id)).length,
      faturamentoMensal,
      lucroEstimado
    };

    this.metricas$.next(metricas);
  }

  async carregarVendasPorPeriodo(estabelecimentoId: number): Promise<void> {
    const historico = await firstValueFrom(
      this.http.get<any[]>(`${this.apiBase}/Compra/historico?estabelecimentoId=${estabelecimentoId}`)
    );

    const hoje = new Date();
    const periodos: VendasPorPeriodo[] = [];

    for (let diasAtras = 6; diasAtras >= 0; diasAtras--) {
      const data = new Date(hoje);
      data.setDate(hoje.getDate() - diasAtras);
      const dataKey = data.toISOString().slice(0, 10);
      const vendasNoDia = (historico || []).filter(item => new Date(item.dataVenda).toISOString().slice(0, 10) === dataKey);
      const valor = vendasNoDia.reduce((sum, item) => sum + Number(item.valorUnitario) * Number(item.quantidade), 0);
      const quantidade = vendasNoDia.reduce((sum, item) => sum + Number(item.quantidade), 0);
      periodos.push({ data: dataKey, valor, quantidade });
    }

    this.vendasPorPeriodo$.next(periodos);
  }

  async carregarProdutosMaisVendidos(estabelecimentoId: number): Promise<void> {
    const historico = await firstValueFrom<any[]>(
      this.http.get<any[]>(`${this.apiBase}/Compra/historico?estabelecimentoId=${estabelecimentoId}`)
    );

    const agruparPorProduto = (historico || []).reduce<Map<number, ProdutoMaisVendido>>((map, item) => {
      const produtoId = Number(item.produtoId);
      const entrada = map.get(produtoId) || {
        produtoId,
        nome: item.nomeProduto || item.descricaoProduto || 'Produto desconhecido',
        quantidade: 0,
        valor: 0
      };
      entrada.quantidade += Number(item.quantidade);
      entrada.valor += Number(item.valorUnitario) * Number(item.quantidade);
      map.set(produtoId, entrada);
      return map;
    }, new Map<number, ProdutoMaisVendido>());

    const produtos = Array.from(agruparPorProduto.values())
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 5);

    this.produtosMaisVendidos$.next(produtos);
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
