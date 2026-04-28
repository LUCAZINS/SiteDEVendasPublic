import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { timeout } from 'rxjs';

interface LojaPublica {
  id: number;
  nome: string;
  slug: string;
  imagemUrl?: string | null;
  corTema?: string | null;
  endereco?: string | null;
  telefone?: string | null;
  taxaEntrega?: number;
  statusOnline?: string | null;
}

interface CategoriaPublica {
  id: number;
  nome: string;
  imagemUrl?: string | null;
}

interface ProdutoPublico {
  id: number;
  categoria?: string | null;
  nome?: string | null;
  descricao?: string | null;
  precoDeVenda?: number;
  quantidade?: number;
  status?: string | number;
  imagemUrl?: string | null;
}

interface ItemCarrinho {
  produto: ProdutoPublico;
  quantidade: number;
}

@Component({
  selector: 'app-cliente-cardapio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="cliente-shell">
      <section class="phone-page" *ngIf="!carregando && !erro">
        <header class="cliente-topbar">
          <button type="button" class="icon-btn" aria-label="Voltar" (click)="voltarInicio()">‹</button>
          <button type="button" class="address-btn" (click)="abrirAba('perfil')">
            <span>{{ loja?.endereco || loja?.nome || 'Endereco' }}</span>
            <strong>⌄</strong>
          </button>
          <button type="button" class="bell-btn" aria-label="Pedidos" (click)="abrirAba('pedidos')">▤</button>
        </header>

        <button type="button" class="coupon-strip" [class.used]="cupomAtivo" (click)="alternarCupom()">
          <span>{{ cupomAtivo ? 'Cupom aplicado no pedido' : 'Cupons de ate R$10 off no clube' }}</span>
          <strong>›</strong>
        </button>

        <section class="service-mode">
          <div class="mode-tabs">
            <button type="button" [class.active]="modoAtendimento === 'Mesa'" (click)="setModo('Mesa')">Mesa</button>
            <button type="button" [class.active]="modoAtendimento === 'Delivery'" (click)="setModo('Delivery')">Delivery</button>
            <button type="button" [class.active]="modoAtendimento === 'Retirada'" (click)="setModo('Retirada')">Retirada</button>
          </div>

          <label *ngIf="modoAtendimento === 'Mesa'">
            <span>Numero da mesa</span>
            <input type="number" min="1" inputmode="numeric" [(ngModel)]="numeroMesa" placeholder="Ex.: 12" />
          </label>

          <label *ngIf="modoAtendimento === 'Delivery'">
            <span>Endereco de entrega</span>
            <input type="text" [(ngModel)]="enderecoEntrega" placeholder="Rua, numero e bairro" />
          </label>

          <p *ngIf="modoAtendimento === 'Retirada'">Retire seu pedido no balcao do estabelecimento.</p>
        </section>

        <ng-container *ngIf="abaAtiva === 'inicio'">
          <section class="hero-card" [style.background-image]="heroImagem" (click)="adicionarAoCarrinho(produtoHero)">
            <div class="hero-shade"></div>
            <div class="hero-content">
              <strong>{{ produtoHero?.nome || loja?.nome || 'Cardapio' }}</strong>
              <span *ngIf="produtoHero">R$ {{ preco(produtoHero) | number: '1.2-2' }}</span>
            </div>
            <div class="hero-dots">
              <span class="active"></span>
              <span></span>
              <span></span>
              <span></span>
            </div>
          </section>

          <section class="category-strip">
            <button type="button" class="category-card" [class.active]="categoriaSelecionada === 'Todos'" (click)="selecionarCategoria('Todos')">
              <span>Tudo</span>
              <strong>Todos</strong>
            </button>

            <button
              type="button"
              class="category-card"
              [class.active]="categoriaSelecionada === categoria.nome"
              *ngFor="let categoria of categoriasVisiveis"
              (click)="selecionarCategoria(categoria.nome)"
            >
              <img *ngIf="categoria.imagemUrl" [src]="categoria.imagemUrl" [alt]="categoria.nome" />
              <span *ngIf="!categoria.imagemUrl">{{ iconeCategoria(categoria.nome) }}</span>
              <strong>{{ categoria.nome }}</strong>
            </button>
          </section>

          <section class="content-section">
            <h2>Pratos principais</h2>
            <div class="featured-row" *ngIf="produtosDestaque.length > 0; else semProdutos">
              <article class="repeat-card" *ngFor="let produto of produtosDestaque">
                <img [src]="imagemProduto(produto)" [alt]="produto.nome || 'Produto'" />
                <div>
                  <h3>{{ produto.nome }}</h3>
                  <p>{{ produto.categoria || loja?.nome }}</p>
                  <strong>R$ {{ preco(produto) | number: '1.2-2' }}</strong>
                </div>
                <button type="button" (click)="adicionarAoCarrinho(produto)">Adicionar</button>
              </article>
            </div>
          </section>

          <section class="content-section">
            <h2>Perfeitos pra voce</h2>
            <div class="perfect-grid">
              <article class="perfect-card" *ngFor="let produto of produtosAleatorios" (click)="adicionarAoCarrinho(produto)">
                <div class="image-wrap">
                  <img [src]="imagemProduto(produto)" [alt]="produto.nome || 'Produto'" />
                  <span class="score">♥ {{ notaProduto(produto.id) }}%</span>
                  <span class="delivery" *ngIf="(loja?.taxaEntrega || 0) === 0">Gratis</span>
                </div>
                <h3>{{ produto.nome }}</h3>
                <p>{{ produto.descricao || produto.categoria || 'Produto selecionado' }}</p>
                <strong>R$ {{ preco(produto) | number: '1.2-2' }}</strong>
              </article>
            </div>
          </section>
        </ng-container>

        <section class="content-section search-view" *ngIf="abaAtiva === 'busca'">
          <h2>Buscar produtos</h2>
          <input class="search-input" type="search" [(ngModel)]="termoBusca" placeholder="Nome, categoria ou descricao" />

          <div class="product-list">
            <article class="list-card" *ngFor="let produto of produtosBusca">
              <img [src]="imagemProduto(produto)" [alt]="produto.nome || 'Produto'" />
              <div>
                <h3>{{ produto.nome }}</h3>
                <p>{{ produto.descricao || produto.categoria || loja?.nome }}</p>
                <strong>R$ {{ preco(produto) | number: '1.2-2' }}</strong>
              </div>
              <button type="button" (click)="adicionarAoCarrinho(produto)">+</button>
            </article>
          </div>
        </section>

        <section class="content-section cart-view" *ngIf="abaAtiva === 'pedidos'">
          <h2>Seu pedido</h2>
          <p class="notice" *ngIf="mensagemPedido">{{ mensagemPedido }}</p>

          <div class="empty-cart" *ngIf="carrinho.length === 0">Nenhum produto adicionado ainda.</div>

          <article class="cart-item" *ngFor="let item of carrinho">
            <div>
              <strong>{{ item.produto.nome }}</strong>
              <span>R$ {{ preco(item.produto) | number: '1.2-2' }}</span>
            </div>
            <div class="qty-actions">
              <button type="button" (click)="alterarQuantidade(item.produto.id, -1)">-</button>
              <span>{{ item.quantidade }}</span>
              <button type="button" (click)="alterarQuantidade(item.produto.id, 1)">+</button>
            </div>
          </article>

          <div class="total-box" *ngIf="carrinho.length > 0">
            <span>Subtotal</span>
            <strong>R$ {{ subtotalCarrinho | number: '1.2-2' }}</strong>
            <span>Entrega</span>
            <strong>R$ {{ taxaEntregaAplicada | number: '1.2-2' }}</strong>
            <span class="total">Total</span>
            <strong class="total">R$ {{ totalCarrinho | number: '1.2-2' }}</strong>
          </div>

          <button type="button" class="checkout-btn" [disabled]="carrinho.length === 0" (click)="finalizarPedido()">
            Finalizar pedido
          </button>
        </section>

        <section class="content-section profile-view" *ngIf="abaAtiva === 'perfil'">
          <h2>{{ loja?.nome || 'Estabelecimento' }}</h2>
          <p>{{ loja?.endereco || 'Endereco nao informado' }}</p>
          <p>{{ loja?.telefone || 'Telefone nao informado' }}</p>
          <p>Status: {{ loja?.statusOnline || 'Disponivel' }}</p>
          <button type="button" class="checkout-btn secondary" (click)="abrirAba('inicio')">Voltar ao cardapio</button>
        </section>

        <button type="button" class="cart-fab" *ngIf="quantidadeCarrinho > 0" (click)="abrirAba('pedidos')">
          {{ quantidadeCarrinho }} item(ns) - R$ {{ totalCarrinho | number: '1.2-2' }}
        </button>

        <nav class="bottom-nav">
          <button type="button" [class.active]="abaAtiva === 'inicio'" (click)="abrirAba('inicio')"><span>⌂</span>Inicio</button>
          <button type="button" [class.active]="abaAtiva === 'busca'" (click)="abrirAba('busca')"><span>⌕</span>Busca</button>
          <button type="button" [class.active]="abaAtiva === 'pedidos'" (click)="abrirAba('pedidos')"><span>▤</span>Pedidos</button>
          <button type="button" [class.active]="abaAtiva === 'perfil'" (click)="abrirAba('perfil')"><span>♙</span>Perfil</button>
        </nav>

        <ng-template #semProdutos>
          <p class="empty-cart">Nenhum produto disponivel para esta categoria.</p>
        </ng-template>
      </section>

      <section class="phone-page state-page" *ngIf="carregando">
        <p>Carregando cardapio...</p>
        <small *ngIf="apiLojaUrl">Buscando em {{ apiLojaUrl }}</small>
      </section>

      <section class="phone-page state-page" *ngIf="!carregando && erro">
        <h1>Cardapio indisponivel</h1>
        <p>{{ erro }}</p>
      </section>
    </main>
  `,
  styleUrl: './cliente-cardapio.component.scss'
})
export class ClienteCardapioComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly apiBase = 'http://localhost:5294/api';
  private readonly requestTimeoutMs = 5000;

  carregando = true;
  erro = '';
  loja: LojaPublica | null = null;
  categorias: CategoriaPublica[] = [];
  produtos: ProdutoPublico[] = [];
  carrinho: ItemCarrinho[] = [];
  modoAtendimento: 'Mesa' | 'Delivery' | 'Retirada' = 'Retirada';
  abaAtiva: 'inicio' | 'busca' | 'pedidos' | 'perfil' = 'inicio';
  categoriaSelecionada = 'Todos';
  termoBusca = '';
  numeroMesa = '';
  enderecoEntrega = '';
  apiLojaUrl = '';
  cupomAtivo = false;
  mensagemPedido = '';

  ngOnInit(): void {
    const lojaId = Number(this.route.snapshot.paramMap.get('lojaId') ?? 0);
    if (lojaId <= 0) {
      this.erro = 'Loja nao informada.';
      this.carregando = false;
      return;
    }

    this.apiLojaUrl = `${this.apiBase}/lojas/id/${lojaId}`;
    this.carregando = false;

    this.comTimeout<LojaPublica>(this.apiLojaUrl).subscribe({
      next: loja => {
        this.loja = loja;
      },
      error: error => {
        console.error('Erro ao carregar loja:', error);
        this.erro = `Nao foi possivel carregar a loja "${lojaId}". Teste a API: ${this.apiLojaUrl}`;
      }
    });

    this.comTimeout<CategoriaPublica[]>(`${this.apiBase}/categorias/estabelecimento/${lojaId}`).subscribe({
      next: categorias => {
        this.categorias = categorias ?? [];
      },
      error: error => {
        console.warn('Nao foi possivel carregar categorias:', error);
        this.categorias = [];
      }
    });

    this.comTimeout<ProdutoPublico[]>(`${this.apiBase}/produtos/estabelecimento/${lojaId}`).subscribe({
      next: produtos => {
        this.produtos = (produtos ?? []).filter(produto => this.produtoAtivo(produto));
      },
      error: error => {
        console.warn('Nao foi possivel carregar produtos:', error);
        this.produtos = [];
      }
    });
  }

  get categoriasVisiveis(): CategoriaPublica[] {
    if (this.categorias.length > 0) {
      return this.categorias.slice(0, 6);
    }

    const nomes = Array.from(new Set(this.produtos.map(p => p.categoria).filter(Boolean))) as string[];
    return nomes.slice(0, 6).map((nome, index) => ({ id: index + 1, nome }));
  }

  get produtosFiltrados(): ProdutoPublico[] {
    if (this.categoriaSelecionada === 'Todos') {
      return this.produtos;
    }

    return this.produtos.filter(p => (p.categoria || '').toLowerCase() === this.categoriaSelecionada.toLowerCase());
  }

  get produtoHero(): ProdutoPublico | null {
    return this.produtosDestaque[0] ?? this.produtos[0] ?? null;
  }

  get produtosDestaque(): ProdutoPublico[] {
    return [...this.produtosFiltrados]
      .sort((a, b) => Number(Boolean(b.imagemUrl)) - Number(Boolean(a.imagemUrl)))
      .slice(0, 6);
  }

  get produtosAleatorios(): ProdutoPublico[] {
    return [...this.produtosFiltrados]
      .sort((a, b) => this.hashProduto(a.id) - this.hashProduto(b.id))
      .slice(0, 8);
  }

  get produtosBusca(): ProdutoPublico[] {
    const termo = this.termoBusca.trim().toLowerCase();
    if (!termo) {
      return this.produtos.slice(0, 12);
    }

    return this.produtos.filter(produto => {
      const texto = `${produto.nome ?? ''} ${produto.categoria ?? ''} ${produto.descricao ?? ''}`.toLowerCase();
      return texto.includes(termo);
    });
  }

  get heroImagem(): string {
    const imagem = this.produtoHero ? this.imagemProduto(this.produtoHero) : this.loja?.imagemUrl;
    return imagem ? `url("${imagem}")` : 'linear-gradient(135deg, #ee2b4a, #ffb15c)';
  }

  get quantidadeCarrinho(): number {
    return this.carrinho.reduce((total, item) => total + item.quantidade, 0);
  }

  get subtotalCarrinho(): number {
    return this.carrinho.reduce((total, item) => total + (this.preco(item.produto) * item.quantidade), 0);
  }

  get taxaEntregaAplicada(): number {
    return this.modoAtendimento === 'Delivery' ? Number(this.loja?.taxaEntrega ?? 0) : 0;
  }

  get totalCarrinho(): number {
    const desconto = this.cupomAtivo ? Math.min(10, this.subtotalCarrinho * 0.1) : 0;
    return Math.max(0, this.subtotalCarrinho + this.taxaEntregaAplicada - desconto);
  }

  abrirAba(aba: 'inicio' | 'busca' | 'pedidos' | 'perfil'): void {
    this.abaAtiva = aba;
  }

  voltarInicio(): void {
    this.abaAtiva = 'inicio';
    this.categoriaSelecionada = 'Todos';
    this.termoBusca = '';
  }

  setModo(modo: 'Mesa' | 'Delivery' | 'Retirada'): void {
    this.modoAtendimento = modo;
    this.mensagemPedido = '';
  }

  selecionarCategoria(nome: string): void {
    this.categoriaSelecionada = nome;
    this.abaAtiva = 'inicio';
  }

  alternarCupom(): void {
    this.cupomAtivo = !this.cupomAtivo;
    this.mensagemPedido = this.cupomAtivo ? 'Cupom aplicado ao carrinho.' : 'Cupom removido.';
  }

  adicionarAoCarrinho(produto: ProdutoPublico | null): void {
    if (!produto) return;

    const existente = this.carrinho.find(item => item.produto.id === produto.id);
    if (existente) {
      existente.quantidade += 1;
    } else {
      this.carrinho = [...this.carrinho, { produto, quantidade: 1 }];
    }

    this.mensagemPedido = `${produto.nome || 'Produto'} adicionado ao pedido.`;
  }

  alterarQuantidade(produtoId: number, delta: number): void {
    this.carrinho = this.carrinho
      .map(item => item.produto.id === produtoId ? { ...item, quantidade: item.quantidade + delta } : item)
      .filter(item => item.quantidade > 0);
  }

  finalizarPedido(): void {
    if (this.carrinho.length === 0) {
      this.mensagemPedido = 'Adicione ao menos um produto antes de finalizar.';
      return;
    }

    if (this.modoAtendimento === 'Mesa' && !this.numeroMesa.trim()) {
      this.mensagemPedido = 'Informe o numero da mesa.';
      return;
    }

    if (this.modoAtendimento === 'Delivery' && !this.enderecoEntrega.trim()) {
      this.mensagemPedido = 'Informe o endereco de entrega.';
      return;
    }

    const local = this.modoAtendimento === 'Mesa'
      ? `Mesa ${this.numeroMesa}`
      : this.modoAtendimento === 'Delivery'
        ? this.enderecoEntrega
        : 'Retirada no balcao';

    this.mensagemPedido = `Pedido montado para ${local}. Total: R$ ${this.totalCarrinho.toFixed(2)}.`;
  }

  preco(produto: ProdutoPublico): number {
    return Number(produto.precoDeVenda ?? 0);
  }

  imagemProduto(produto: ProdutoPublico): string {
    return produto.imagemUrl || this.loja?.imagemUrl || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80';
  }

  iconeCategoria(nome: string): string {
    const normalizado = nome.toLowerCase();
    if (normalizado.includes('bebida')) return 'Beb';
    if (normalizado.includes('pizza')) return 'Piz';
    if (normalizado.includes('doce') || normalizado.includes('sobremesa')) return 'Doc';
    if (normalizado.includes('lanche') || normalizado.includes('burger')) return 'Lan';
    return 'Cat';
  }

  notaProduto(id: number): number {
    return 94 + (this.hashProduto(id) % 6);
  }

  private produtoAtivo(produto: ProdutoPublico): boolean {
    const status = produto.status;
    if (typeof status === 'number') {
      return status === 0;
    }

    if (typeof status === 'string') {
      return status.toLowerCase().includes('ativo');
    }

    return true;
  }

  private hashProduto(id: number): number {
    return (Number(id || 1) * 9301 + 49297) % 233280;
  }

  private comTimeout<T>(url: string) {
    return this.http.get<T>(url).pipe(timeout(this.requestTimeoutMs));
  }
}
