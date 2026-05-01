import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, of, timeout } from 'rxjs';
import { cepValido, emailOuCpfValido, enderecoMinimoValido, formatarCep, formatarCpf, somenteDigitos } from '../utils/validacao-br';

interface LojaPublica {
  id: number;
  nome: string;
  slug: string;
  imagemUrl?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  corTema?: string | null;
  endereco?: string | null;
  telefone?: string | null;
  taxaEntrega?: number;
  tempoMedioPreparo?: number;
  statusOnline?: string | null;
}

interface ConfiguracaoLojaPublica {
  estabelecimentoId: number;
  nome: string;
  slug?: string | null;
  logo?: string | null;
  banner?: string | null;
  whatsapp?: string | null;
  endereco?: string | null;
  corTema?: string | null;
  taxaEntrega?: number;
  tempoMedioPreparo?: number;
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
  tamanhos?: TamanhoProdutoPublico[];
}

interface TamanhoProdutoPublico {
  id: number;
  nome: string;
  precoDeVenda?: number;
}

interface ItemCarrinho {
  produto: ProdutoPublico;
  tamanho?: TamanhoProdutoPublico | null;
  quantidade: number;
}

interface EnderecoDetalhado {
  completo: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  cep: string;
}

interface EnderecoEntregaForm {
  cep: string;
  cidade: string;
  bairro: string;
  rua: string;
  numero: string;
  complemento: string;
}

interface ClienteSessao {
  token: string;
  email: string;
  nome: string;
  telefone: string;
  enderecoEntrega: string;
  enderecoEntregaForm?: EnderecoEntregaForm;
  modoAtendimento: 'Delivery' | 'Retirada';
  anonimo: boolean;
}

interface PedidoCliente {
  id: number;
  numero: string;
  status: string;
  tipoEntrega: 'Delivery' | 'Retirada' | string;
  enderecoEntrega?: string | null;
  total: number;
  taxaEntrega: number;
  estimadoEmMinutos: number;
  motivoRecusa?: string | null;
  criadoEm: string;
}

@Component({
  selector: 'app-cliente-cardapio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="cliente-shell">
      <section class="phone-page cliente-login-page" *ngIf="!carregando && !erro && !clienteAutenticado">
        <div class="cliente-login-card">
          <h1>{{ loja?.nome || 'Cardapio' }}</h1>
          <p>{{ modoLoginCliente === 'entrar' ? 'Entre com e-mail ou CPF e senha para acompanhar seus pedidos nesta loja.' : 'Crie seu perfil para pedir e acompanhar seus pedidos nesta loja.' }}</p>

          <label *ngIf="modoLoginCliente === 'criar'">
            <span>Nome</span>
            <input type="text" [(ngModel)]="clienteNome" placeholder="Seu nome" />
          </label>

          <label>
            <span>E-mail ou CPF</span>
            <input type="text" [(ngModel)]="clienteEmail" (ngModelChange)="onEmailOuCpfChange($event)" placeholder="voce@email.com ou 000.000.000-00" />
          </label>

          <label>
            <span>Senha</span>
            <input type="password" [(ngModel)]="clienteSenha" placeholder="Sua senha" />
          </label>

          <button type="button" class="checkout-btn" [disabled]="loginClienteCarregando" (click)="loginCliente()">
            {{ loginClienteCarregando ? 'Aguarde...' : (modoLoginCliente === 'entrar' ? 'Entrar no cardapio' : 'Criar perfil') }}
          </button>

          <button
            type="button"
            class="create-profile-link"
            *ngIf="modoLoginCliente === 'entrar'"
            (click)="modoLoginCliente = 'criar'; mensagemLoginCliente = ''"
          >
            Novo por aqui? <strong>Criar</strong>
          </button>

          <button
            type="button"
            class="create-profile-link"
            *ngIf="modoLoginCliente === 'criar'"
            (click)="modoLoginCliente = 'entrar'; mensagemLoginCliente = ''"
          >
            Ja tenho perfil. <strong>Entrar</strong>
          </button>

          <button type="button" class="anonymous-btn" [disabled]="loginClienteCarregando" (click)="entrarAnonimo()">
            Continuar anonimamente
          </button>

          <small>{{ mensagemLoginCliente || (modoLoginCliente === 'entrar' ? 'Use um perfil existente ou crie um novo.' : 'Seu perfil ficara salvo para esta loja.') }}</small>
        </div>
      </section>

      <section class="phone-page" *ngIf="!carregando && !erro && clienteAutenticado">
        <header class="cliente-topbar">
          <button type="button" class="icon-btn" aria-label="Voltar" (click)="voltarInicio()">‹</button>
          <img class="store-logo" *ngIf="loja?.logoUrl || loja?.imagemUrl" [src]="loja?.logoUrl || loja?.imagemUrl || ''" [alt]="loja?.nome || 'Logo'" />
          <button type="button" class="address-btn" (click)="abrirEndereco()">
            <span>{{ loja?.endereco || loja?.nome || 'Endereco' }}</span>
            <strong>⌄</strong>
          </button>
          <button type="button" class="bell-btn" aria-label="Pedidos" (click)="abrirAba('pedidos')">▤</button>
        </header>

        <div class="store-closed-banner" *ngIf="lojaOffline">
          Loja offline no momento. Voce pode consultar o cardapio, mas os pedidos estao pausados.
        </div>

        <section class="service-mode">
          <div class="mode-tabs">
            <button type="button" [class.active]="modoAtendimento === 'Delivery'" (click)="setModo('Delivery')">Delivery</button>
            <button type="button" [class.active]="modoAtendimento === 'Retirada'" (click)="setModo('Retirada')">Retirada</button>
          </div>

          <label *ngIf="modoAtendimento === 'Delivery'">
            <span>Endereco de entrega</span>
          </label>

          <div class="delivery-fields" *ngIf="modoAtendimento === 'Delivery'">
            <label>
              <span>CEP</span>
              <input
                type="text"
                maxlength="9"
                inputmode="numeric"
                [(ngModel)]="enderecoEntregaForm.cep"
                (ngModelChange)="onCepChange($event); salvarSessaoCliente()"
                placeholder="00000-000"
              />
            </label>

            <label>
              <span>Cidade</span>
              <input type="text" [(ngModel)]="enderecoEntregaForm.cidade" (ngModelChange)="salvarSessaoCliente()" placeholder="Sua cidade" />
            </label>

            <label>
              <span>Bairro</span>
              <input type="text" [(ngModel)]="enderecoEntregaForm.bairro" (ngModelChange)="salvarSessaoCliente()" placeholder="Seu bairro" />
            </label>

            <label>
              <span>Endereco</span>
              <input type="text" [(ngModel)]="enderecoEntregaForm.rua" (ngModelChange)="salvarSessaoCliente()" placeholder="Rua / Avenida" />
            </label>

            <label>
              <span>Numero</span>
              <input type="text" inputmode="numeric" [(ngModel)]="enderecoEntregaForm.numero" (ngModelChange)="salvarSessaoCliente()" placeholder="Ex.: 123" />
            </label>

            <label class="full">
              <span>Complemento (opcional)</span>
              <input type="text" [(ngModel)]="enderecoEntregaForm.complemento" (ngModelChange)="salvarSessaoCliente()" placeholder="Apto, bloco, referencia" />
            </label>
          </div>

          <p *ngIf="modoAtendimento === 'Delivery' && !enderecoEntregaCompletoValido()">
            Preencha CEP valido, cidade, bairro, endereco e numero.
          </p>

          <div class="delivery-fee-info" *ngIf="modoAtendimento === 'Delivery'">
            <span>Taxa de entrega</span>
            <strong>R$ {{ taxaEntregaAplicada | number: '1.2-2' }}</strong>
          </div>

          <p *ngIf="modoAtendimento === 'Retirada'">Retire seu pedido no balcao do estabelecimento.</p>
        </section>

        <ng-container *ngIf="abaAtiva === 'inicio'">
          <section class="hero-card" [style.background-image]="heroImagem" (click)="abrirProduto(produtoHero)">
            <div class="hero-shade"></div>
            <div class="hero-content">
              <strong>{{ produtoHero?.nome || loja?.nome || 'Cardapio' }}</strong>
              <span *ngIf="produtoHero">R$ {{ preco(produtoHero) | number: '1.2-2' }}</span>
            </div>
            <div class="hero-dots">
              <span
                *ngFor="let _ of heroDots; let index = index"
                [class.active]="index === heroDotAtivo"
              ></span>
            </div>
          </section>

          <section class="category-strip">
            <button type="button" class="category-card" [class.active]="categoriaSelecionada === 'Todos'" (click)="selecionarCategoria('Todos')">
              <span class="category-icon">Tudo</span>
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
              <span class="category-icon" *ngIf="!categoria.imagemUrl">{{ iconeCategoria(categoria.nome) }}</span>
              <strong>{{ categoria.nome }}</strong>
            </button>
          </section>

          <section class="content-section">
            <h2>Pratos principais</h2>
            <div class="featured-row" *ngIf="produtosDestaque.length > 0; else semProdutos">
              <article class="repeat-card" *ngFor="let produto of produtosDestaque" (click)="abrirProduto(produto)">
                <img [src]="imagemProduto(produto)" [alt]="produto.nome || 'Produto'" />
                <div>
                  <h3>{{ produto.nome }}</h3>
                  <p>{{ produto.categoria || loja?.nome }}</p>
                  <select *ngIf="produto.tamanhos?.length" [(ngModel)]="tamanhosSelecionados[produto.id]">
                    <option [ngValue]="null">Padrao - R$ {{ preco(produto) | number: '1.2-2' }}</option>
                    <option *ngFor="let tamanho of produto.tamanhos" [ngValue]="tamanho.id">
                      {{ tamanho.nome }} - R$ {{ preco(produto, tamanho) | number: '1.2-2' }}
                    </option>
                  </select>
                  <strong>R$ {{ preco(produto, tamanhoSelecionado(produto)) | number: '1.2-2' }}</strong>
                </div>
                <button type="button" (click)="adicionarAoCarrinho(produto); $event.stopPropagation()">Adicionar</button>
              </article>
            </div>
          </section>

          <section class="content-section">
            <h2>Perfeitos pra voce</h2>
            <div class="perfect-grid">
              <article class="perfect-card" *ngFor="let produto of produtosAleatorios" (click)="abrirProduto(produto)">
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
              <button type="button" (click)="adicionarAoCarrinho(produto); $event.stopPropagation()">+</button>
            </article>
          </div>
        </section>

        <section class="content-section product-detail-view" *ngIf="abaAtiva === 'produto' && produtoAberto">
          <button type="button" class="back-link" (click)="abrirAba('inicio')">Voltar</button>
          <img class="product-detail-image" [src]="imagemProduto(produtoAberto)" [alt]="produtoAberto.nome || 'Produto'" />
          <h2>{{ produtoAberto.nome }}</h2>
          <p>{{ produtoAberto.descricao || produtoAberto.categoria || loja?.nome }}</p>

          <label class="detail-size" *ngIf="produtoAberto.tamanhos?.length">
            <span>Tamanho</span>
            <select [(ngModel)]="tamanhosSelecionados[produtoAberto.id]">
              <option [ngValue]="null">Padrao - R$ {{ preco(produtoAberto) | number: '1.2-2' }}</option>
              <option *ngFor="let tamanho of produtoAberto.tamanhos" [ngValue]="tamanho.id">
                {{ tamanho.nome }} - R$ {{ preco(produtoAberto, tamanho) | number: '1.2-2' }}
              </option>
            </select>
          </label>

          <div class="detail-total">
            <span>Valor</span>
            <strong>R$ {{ preco(produtoAberto, tamanhoSelecionado(produtoAberto)) | number: '1.2-2' }}</strong>
          </div>

          <button type="button" class="checkout-btn" (click)="adicionarAoCarrinho(produtoAberto); abrirAba('pedidos')">
            Adicionar ao pedido
          </button>
        </section>

        <section class="content-section cart-view" *ngIf="abaAtiva === 'pedidos'">
          <div class="cart-header">
            <h2>Pedido atual</h2>
            <button type="button" (click)="abrirAba('inicio')">Retornar ao cardapio</button>
          </div>
          <p class="notice" *ngIf="mensagemPedido">{{ mensagemPedido }}</p>

          <div class="customer-box" *ngIf="carrinho.length > 0">
            <input type="text" [(ngModel)]="clienteNome" placeholder="Seu nome" />
            <input type="tel" [(ngModel)]="clienteTelefone" placeholder="Telefone/WhatsApp" />
          </div>

          <div class="empty-cart" *ngIf="carrinho.length === 0">
            <strong>Nenhum produto no pedido atual.</strong>
            <span>Voce pode montar um novo pedido enquanto acompanha os anteriores.</span>
            <button type="button" (click)="abrirAba('inicio')">Adicionar produtos</button>
          </div>

          <article class="cart-item" *ngFor="let item of carrinho">
            <div>
              <strong>{{ item.produto.nome }} <small *ngIf="item.tamanho">({{ item.tamanho.nome }})</small></strong>
              <span>R$ {{ preco(item.produto, item.tamanho) | number: '1.2-2' }}</span>
            </div>
            <div class="qty-actions">
              <button type="button" (click)="alterarQuantidade(item, -1)">-</button>
              <span>{{ item.quantidade }}</span>
              <button type="button" (click)="alterarQuantidade(item, 1)">+</button>
            </div>
          </article>

          <div class="total-box" *ngIf="carrinho.length > 0">
            <span>Tempo estimado</span>
            <strong>{{ tempoEstimado }} min</strong>
            <span>Subtotal</span>
            <strong>R$ {{ subtotalCarrinho | number: '1.2-2' }}</strong>
            <span>Entrega</span>
            <strong>R$ {{ taxaEntregaAplicada | number: '1.2-2' }}</strong>
            <span class="total">Total</span>
            <strong class="total">R$ {{ totalCarrinho | number: '1.2-2' }}</strong>
          </div>

          <button type="button" class="checkout-btn" [disabled]="carrinho.length === 0 || lojaOffline" (click)="finalizarPedido()">
            <span *ngIf="!finalizarCarregando">Finalizar pedido</span>
            <span *ngIf="finalizarCarregando">Enviando...</span>
          </button>

          <section class="sent-orders" *ngIf="pedidosCliente.length > 0">
            <div class="sent-orders-header">
              <h3>Pedidos feitos</h3>
              <small>{{ pedidosClienteAtualizando ? 'Atualizando...' : (pedidosClienteAtualizadoEm ? ('Atualizado ' + (pedidosClienteAtualizadoEm | date: 'HH:mm:ss')) : 'Atualiza automaticamente') }}</small>
            </div>
            <article class="sent-order" *ngFor="let pedido of pedidosCliente">
              <div>
                <strong>{{ pedido.numero }}</strong>
                <span>{{ textoStatusPedido(pedido) }}</span>
                <small>{{ pedido.tipoEntrega }}</small>
                <small *ngIf="pedido.tipoEntrega === 'Delivery'">Taxa de entrega: R$ {{ pedido.taxaEntrega | number: '1.2-2' }}</small>
                <small *ngIf="pedido.enderecoEntrega">Entrega: {{ pedido.enderecoEntrega }}</small>
                <small *ngIf="pedido.motivoRecusa">Motivo: {{ pedido.motivoRecusa }}</small>
              </div>
              <strong>R$ {{ pedido.total | number: '1.2-2' }}</strong>
            </article>
          </section>
        </section>

        <section class="content-section address-view" *ngIf="abaAtiva === 'endereco'">
          <div class="address-header">
            <span>Localizacao</span>
            <h2>{{ loja?.nome || 'Estabelecimento' }}</h2>
          </div>

          <div class="address-main-card">
            <span>Endereco completo</span>
            <strong>{{ enderecoDetalhado.completo }}</strong>
          </div>

          <div class="address-grid">
            <div class="address-panel wide">
              <span>Rua / Avenida</span>
              <strong>{{ enderecoDetalhado.rua }}</strong>
            </div>

            <div class="address-panel">
              <span>Numero</span>
              <strong>{{ enderecoDetalhado.numero }}</strong>
            </div>

            <div class="address-panel">
              <span>Bairro</span>
              <strong>{{ enderecoDetalhado.bairro }}</strong>
            </div>

            <div class="address-panel">
              <span>Cidade</span>
              <strong>{{ enderecoDetalhado.cidade }}</strong>
            </div>

            <div class="address-panel">
              <span>CEP</span>
              <strong>{{ enderecoDetalhado.cep }}</strong>
            </div>
          </div>

          <div class="address-info-row">
            <div>
              <span>Contato</span>
              <strong>{{ loja?.telefone || 'Telefone nao informado' }}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{{ loja?.statusOnline || 'Disponivel' }}</strong>
            </div>
          </div>

          <button type="button" class="checkout-btn secondary" (click)="abrirAba('inicio')">Voltar ao cardapio</button>
        </section>

        <section class="content-section profile-view" *ngIf="abaAtiva === 'perfil'">
          <h2>{{ loja?.nome || 'Estabelecimento' }}</h2>
          <p>Cliente: {{ clienteEmail || clienteNome || 'Anonimo' }}</p>
          <p>{{ loja?.endereco || 'Endereco nao informado' }}</p>
          <p>{{ loja?.telefone || 'Telefone nao informado' }}</p>
          <p>Status: {{ loja?.statusOnline || 'Disponivel' }}</p>
          <button type="button" class="checkout-btn secondary" (click)="trocarPerfil()">Trocar perfil</button>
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
export class ClienteCardapioComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly apiBase = 'http://localhost:5294/api';
  private readonly requestTimeoutMs = 5000;
  private readonly intervaloCarrosselMs = 3500;
  private readonly intervaloAtualizacaoPedidosMs = 3000;
  private readonly clienteSessaoStorageKey = 'clienteCardapioSessao';
  private carrosselTimer = 0;
  private pedidosTimer = 0;
  private primeiraCargaPedidosCliente = true;
  private statusPedidosCliente = new Map<number, string>();
  private readonly atualizarPedidosAoFocar = () => this.carregarPedidosCliente();

  carregando = false;
  erro = '';
  loja: LojaPublica | null = null;
  categorias: CategoriaPublica[] = [];
  produtos: ProdutoPublico[] = [];
  carrinho: ItemCarrinho[] = [];
  modoAtendimento: 'Delivery' | 'Retirada' = 'Retirada';
  abaAtiva: 'inicio' | 'busca' | 'pedidos' | 'perfil' | 'endereco' | 'produto' = 'inicio';
  categoriaSelecionada = 'Todos';
  termoBusca = '';
  enderecoEntrega = '';
  enderecoEntregaForm: EnderecoEntregaForm = {
    cep: '',
    cidade: '',
    bairro: '',
    rua: '',
    numero: '',
    complemento: ''
  };
  clienteNome = '';
  clienteEmail = '';
  clienteSenha = '';
  clienteTelefone = '';
  clienteAutenticado = false;
  clienteAnonimo = false;
  loginClienteCarregando = false;
  mensagemLoginCliente = '';
  modoLoginCliente: 'entrar' | 'criar' = 'entrar';
  apiLojaUrl = '';
  mensagemPedido = '';
  finalizarCarregando = false;
  produtoHeroIndex = 0;
  categoriaAutoIndex = 0;
  lojaId = 0;
  tamanhosSelecionados: Record<number, number | null> = {};
  clienteToken = '';
  pedidosCliente: PedidoCliente[] = [];
  produtoAberto: ProdutoPublico | null = null;
  pedidosClienteAtualizando = false;
  pedidosClienteAtualizadoEm: Date | null = null;

  ngOnInit(): void {
    this.lojaId = Number(this.route.snapshot.paramMap.get('lojaId') ?? 0);
    if (this.lojaId <= 0) {
      this.erro = 'Loja nao informada.';
      this.carregando = false;
      return;
    }

    this.apiLojaUrl = `${this.apiBase}/lojas/id/${this.lojaId}`;
    this.carregando = false;
    this.erro = '';
    this.carregarSessaoCliente();
    this.carregarPedidosCliente();

    forkJoin({
      loja: this.comTimeout<LojaPublica>(this.apiLojaUrl),
      configuracao: this.comTimeout<ConfiguracaoLojaPublica>(`${this.apiBase}/Estabelecimento/${this.lojaId}/configuracao`).pipe(
        catchError(error => {
          console.warn('Nao foi possivel carregar configuracao da loja:', error);
          return of(null);
        })
      )
    }).subscribe({
      next: ({ loja, configuracao }) => {
        this.loja = configuracao ? this.mesclarLojaComConfiguracao(loja, configuracao) : loja;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Erro ao carregar loja:', error);
        this.loja = { id: this.lojaId, nome: 'Cardapio', slug: String(this.lojaId) };
        this.cdr.detectChanges();
      }
    });

    this.comTimeout<CategoriaPublica[]>(`${this.apiBase}/categorias/estabelecimento/${this.lojaId}`).subscribe({
      next: categorias => {
        this.categorias = categorias ?? [];
        this.cdr.detectChanges();
      },
      error: error => {
        console.warn('Nao foi possivel carregar categorias:', error);
        this.categorias = [];
        this.cdr.detectChanges();
      }
    });

    this.comTimeout<ProdutoPublico[]>(`${this.apiBase}/produtos/estabelecimento/${this.lojaId}`).subscribe({
      next: produtos => {
        this.produtos = (produtos ?? []).filter(produto => this.produtoAtivo(produto));
        this.produtoHeroIndex = 0;
        this.iniciarCarrossel();
        this.cdr.detectChanges();
      },
      error: error => {
        console.warn('Nao foi possivel carregar produtos:', error);
        this.produtos = [];
        this.cdr.detectChanges();
      }
    });

    this.iniciarCarrossel();
    window.addEventListener('focus', this.atualizarPedidosAoFocar);
  }

  ngOnDestroy(): void {
    this.pararCarrossel();
    this.pararAtualizacaoPedidos();
    window.removeEventListener('focus', this.atualizarPedidosAoFocar);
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
    if (this.produtos.length === 0) {
      return null;
    }

    return this.produtos[this.produtoHeroIndex % this.produtos.length] ?? this.produtos[0] ?? null;
  }

  get heroDots(): number[] {
    const total = Math.min(Math.max(this.produtos.length, 1), 4);
    return Array.from({ length: total }, (_, index) => index);
  }

  get heroDotAtivo(): number {
    if (this.produtos.length <= 1) {
      return 0;
    }

    return this.produtoHeroIndex % this.heroDots.length;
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
    const imagem = this.loja?.bannerUrl || (this.produtoHero ? this.imagemProduto(this.produtoHero) : this.loja?.imagemUrl);
    return imagem ? `url("${imagem}")` : 'linear-gradient(135deg, #ee2b4a, #ffb15c)';
  }

  get quantidadeCarrinho(): number {
    return this.carrinho.reduce((total, item) => total + item.quantidade, 0);
  }

  get subtotalCarrinho(): number {
    return this.carrinho.reduce((total, item) => total + (this.preco(item.produto, item.tamanho) * item.quantidade), 0);
  }

  get taxaEntregaAplicada(): number {
    return this.modoAtendimento === 'Delivery' ? Number(this.loja?.taxaEntrega ?? 0) : 0;
  }

  get totalCarrinho(): number {
    return Math.max(0, this.subtotalCarrinho + this.taxaEntregaAplicada);
  }

  get tempoEstimado(): number {
    return Number(this.loja?.tempoMedioPreparo ?? 0);
  }

  get lojaOffline(): boolean {
    const status = (this.loja?.statusOnline || '').toLowerCase();
    return Boolean(this.loja && status !== 'online');
  }

  get enderecoDetalhado(): EnderecoDetalhado {
    return this.parseEndereco(this.loja?.endereco);
  }

  abrirAba(aba: 'inicio' | 'busca' | 'pedidos' | 'perfil' | 'endereco' | 'produto'): void {
    this.abaAtiva = aba;
    if (aba === 'pedidos') {
      this.carregarPedidosCliente(true);
    }
  }

  abrirProduto(produto: ProdutoPublico | null): void {
    if (!produto) return;
    this.produtoAberto = produto;
    this.abaAtiva = 'produto';
  }

  loginCliente(): void {
    if (!this.clienteEmail.trim() || !this.clienteSenha.trim()) {
      this.mensagemLoginCliente = 'Informe e-mail e senha.';
      return;
    }

    if (!emailOuCpfValido(this.clienteEmail)) {
      this.mensagemLoginCliente = 'Informe um e-mail ou CPF valido.';
      return;
    }

    this.loginClienteCarregando = true;
    this.mensagemLoginCliente = '';

    const endpoint = this.modoLoginCliente === 'entrar' ? 'login' : 'criar';
    this.http.post<any>(`${this.apiBase}/ClienteAuth/${endpoint}`, {
      estabelecimentoId: this.lojaId,
      emailOuCpf: this.clienteEmail,
      senha: this.clienteSenha,
      nome: this.clienteNome,
      telefone: this.clienteTelefone
    }).subscribe({
      next: cliente => {
        this.clienteAutenticado = true;
        this.clienteAnonimo = Boolean(cliente.anonimo);
        this.clienteToken = cliente.clienteToken;
        this.clienteEmail = cliente.email || this.clienteEmail;
        this.clienteNome = cliente.nome || this.clienteNome;
        this.clienteTelefone = cliente.telefone || this.clienteTelefone;
        this.preencherEnderecoEntregaFromTexto(cliente.endereco || this.enderecoEntrega);
        this.salvarSessaoCliente();
        this.iniciarAtualizacaoPedidos();
        this.carregarPedidosCliente(true);
        this.loginClienteCarregando = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Erro no login do cliente:', error);
        this.mensagemLoginCliente = this.mensagemErroLoginCliente(error);
        this.loginClienteCarregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  entrarAnonimo(): void {
    this.loginClienteCarregando = true;
    this.mensagemLoginCliente = '';

    this.http.post<any>(`${this.apiBase}/ClienteAuth/anonimo`, {
      estabelecimentoId: this.lojaId
    }).subscribe({
      next: cliente => {
        this.clienteAutenticado = true;
        this.clienteAnonimo = true;
        this.clienteToken = cliente.clienteToken;
        this.clienteEmail = '';
        this.clienteNome = cliente.nome || 'Cliente anonimo';
        this.clienteTelefone = '';
        this.salvarSessaoCliente();
        this.iniciarAtualizacaoPedidos();
        this.carregarPedidosCliente(true);
        this.loginClienteCarregando = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Erro ao criar cliente anonimo:', error);
        this.mensagemLoginCliente = 'Nao foi possivel entrar anonimamente.';
        this.loginClienteCarregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  trocarPerfil(): void {
    this.limparSessaoCliente();
    this.modoLoginCliente = 'entrar';
    this.mensagemLoginCliente = '';
    this.abaAtiva = 'inicio';
    this.cdr.detectChanges();
  }

  voltarInicio(): void {
    this.abaAtiva = 'inicio';
    this.categoriaSelecionada = 'Todos';
    this.termoBusca = '';
  }

  setModo(modo: 'Delivery' | 'Retirada'): void {
    this.modoAtendimento = modo;
    this.mensagemPedido = '';
    this.salvarSessaoCliente();
  }

  selecionarCategoria(nome: string): void {
    this.categoriaSelecionada = nome;
    this.abaAtiva = 'inicio';
    const produtoIndex = nome === 'Todos'
      ? 0
      : this.produtos.findIndex(produto => (produto.categoria || '').toLowerCase() === nome.toLowerCase());

    if (produtoIndex >= 0) {
      this.produtoHeroIndex = produtoIndex;
    }
  }

  abrirEndereco(): void {
    this.abaAtiva = 'endereco';

    if (this.lojaId <= 0) {
      return;
    }

    forkJoin({
      loja: this.comTimeout<LojaPublica>(`${this.apiBase}/lojas/id/${this.lojaId}`),
      configuracao: this.comTimeout<ConfiguracaoLojaPublica>(`${this.apiBase}/Estabelecimento/${this.lojaId}/configuracao`).pipe(
        catchError(error => {
          console.warn('Nao foi possivel carregar configuracao da loja:', error);
          return of(null);
        })
      )
    }).subscribe({
      next: ({ loja, configuracao }) => {
        this.loja = configuracao ? this.mesclarLojaComConfiguracao(loja, configuracao) : loja;
        this.cdr.detectChanges();
      },
      error: error => {
        console.warn('Nao foi possivel atualizar o endereco:', error);
        this.cdr.detectChanges();
      }
    });
  }

  adicionarAoCarrinho(produto: ProdutoPublico | null): void {
    if (!produto) return;
    const tamanho = this.tamanhoSelecionado(produto);

    const existente = this.carrinho.find(item => item.produto.id === produto.id && (item.tamanho?.id ?? null) === (tamanho?.id ?? null));
    if (existente) {
      existente.quantidade += 1;
    } else {
      this.carrinho = [...this.carrinho, { produto, tamanho, quantidade: 1 }];
    }

    this.mensagemPedido = `${produto.nome || 'Produto'} adicionado ao pedido.`;
  }

  alterarQuantidade(itemSelecionado: ItemCarrinho, delta: number): void {
    this.carrinho = this.carrinho
      .map(item => this.mesmoItemCarrinho(item, itemSelecionado) ? { ...item, quantidade: item.quantidade + delta } : item)
      .filter(item => item.quantidade > 0);
  }

  finalizarPedido(): void {
    if (this.lojaOffline) {
      this.mensagemPedido = 'A loja esta offline no momento e nao pode receber pedidos.';
      return;
    }

    if (this.carrinho.length === 0) {
      this.mensagemPedido = 'Adicione ao menos um produto antes de finalizar.';
      return;
    }

    const enderecoDelivery = this.montarEnderecoEntrega();
    this.enderecoEntrega = enderecoDelivery;

    if (!this.clienteNome.trim() || !this.clienteTelefone.trim()) {
      this.mensagemPedido = 'Informe nome e telefone para a loja acompanhar o pedido.';
      return;
    }

    if (this.modoAtendimento === 'Delivery' && !this.enderecoEntregaCompletoValido()) {
      this.mensagemPedido = 'Preencha CEP valido, cidade, bairro, endereco e numero.';
      return;
    }

    if (this.finalizarCarregando) return;
    this.finalizarCarregando = true;

    this.http.post<any>(`${this.apiBase}/Pedido`, {
      estabelecimentoId: this.lojaId,
      clienteNome: this.clienteNome || 'Cliente',
      clienteToken: this.clienteToken,
      clienteAnonimo: this.clienteAnonimo,
      clienteTelefone: this.clienteTelefone || '',
      clienteEmail: this.clienteEmail || '',
      tipoEntrega: this.modoAtendimento,
      enderecoEntrega: this.modoAtendimento === 'Delivery' ? enderecoDelivery : null,
      observacoes: '',
      itens: this.carrinho.map(item => ({
        produtoId: item.produto.id,
        tamanhoId: item.tamanho?.id ?? null,
        quantidade: item.quantidade
      }))
    }).subscribe({
      next: pedido => {
        this.salvarSessaoCliente();
        this.mensagemPedido = `Pedido ${pedido.numero} enviado. Aguardando autorizacao da loja.`;
        this.carrinho = [];
        this.tamanhosSelecionados = {};
        this.carregarPedidosCliente(true);
        this.abaAtiva = 'pedidos';
        this.finalizarCarregando = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('Erro ao finalizar pedido:', error);
        this.mensagemPedido = typeof error?.error === 'string' && error.error.trim()
          ? error.error
          : 'Nao foi possivel enviar o pedido. Tente novamente.';
        this.finalizarCarregando = false;
        this.cdr.detectChanges();
      }
    });
  }

  preco(produto: ProdutoPublico, tamanho?: TamanhoProdutoPublico | null): number {
    return Number(tamanho?.precoDeVenda ?? produto.precoDeVenda ?? 0);
  }

  tamanhoSelecionado(produto: ProdutoPublico): TamanhoProdutoPublico | null {
    const tamanhoId = this.tamanhosSelecionados[produto.id];
    return produto.tamanhos?.find(tamanho => tamanho.id === Number(tamanhoId)) ?? null;
  }

  private mesmoItemCarrinho(a: ItemCarrinho, b: ItemCarrinho): boolean {
    return a.produto.id === b.produto.id && (a.tamanho?.id ?? null) === (b.tamanho?.id ?? null);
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

  private iniciarCarrossel(): void {
    if (this.carrosselTimer) {
      return;
    }

    this.carrosselTimer = window.setInterval(() => {
      if (this.abaAtiva !== 'inicio') {
        return;
      }

      if (this.produtos.length > 0) {
        this.produtoHeroIndex = (this.produtoHeroIndex + 1) % this.produtos.length;
      }

      this.cdr.detectChanges();
    }, this.intervaloCarrosselMs);
  }

  private pararCarrossel(): void {
    if (!this.carrosselTimer) {
      return;
    }

    window.clearInterval(this.carrosselTimer);
    this.carrosselTimer = 0;
  }

  private iniciarAtualizacaoPedidos(): void {
    if (this.pedidosTimer) {
      return;
    }

    this.pedidosTimer = window.setInterval(() => {
      this.carregarPedidosCliente();
    }, this.intervaloAtualizacaoPedidosMs);
  }

  private pararAtualizacaoPedidos(): void {
    if (!this.pedidosTimer) {
      return;
    }

    window.clearInterval(this.pedidosTimer);
    this.pedidosTimer = 0;
  }

  private mesclarLojaComConfiguracao(loja: LojaPublica, configuracao: ConfiguracaoLojaPublica): LojaPublica {
    return {
      ...loja,
      nome: this.primeiroTexto(configuracao.nome, loja.nome),
      slug: this.primeiroTexto(configuracao.slug, loja.slug),
      imagemUrl: this.primeiroTexto(configuracao.logo, loja.logoUrl, loja.imagemUrl),
      logoUrl: this.primeiroTexto(configuracao.logo, loja.logoUrl, loja.imagemUrl),
      bannerUrl: this.primeiroTexto(configuracao.banner, loja.bannerUrl),
      corTema: this.primeiroTexto(configuracao.corTema, loja.corTema),
      endereco: this.primeiroTexto(configuracao.endereco, loja.endereco),
      telefone: this.primeiroTexto(configuracao.whatsapp, loja.telefone),
      taxaEntrega: Number(configuracao.taxaEntrega ?? loja.taxaEntrega ?? 0),
      tempoMedioPreparo: Number(configuracao.tempoMedioPreparo ?? loja.tempoMedioPreparo ?? 0)
    };
  }

  private primeiroTexto(...valores: Array<string | null | undefined>): string {
    return valores.find(valor => typeof valor === 'string' && valor.trim().length > 0)?.trim() ?? '';
  }

  private carregarSessaoCliente(): void {
    const raw = localStorage.getItem(this.clienteSessaoStorageKey);
    const sessao = raw ? JSON.parse(raw) as Partial<ClienteSessao> : {};

    this.clienteToken = sessao.token || this.gerarClienteToken();
    this.clienteAnonimo = Boolean(sessao.anonimo);
    this.clienteEmail = sessao.email || this.clienteEmail;
    this.clienteNome = sessao.nome || this.clienteNome;
    this.clienteTelefone = sessao.telefone || this.clienteTelefone;
    this.enderecoEntrega = sessao.enderecoEntrega || this.enderecoEntrega;
    if (sessao.enderecoEntregaForm) {
      this.enderecoEntregaForm = {
        cep: sessao.enderecoEntregaForm.cep || '',
        cidade: sessao.enderecoEntregaForm.cidade || '',
        bairro: sessao.enderecoEntregaForm.bairro || '',
        rua: sessao.enderecoEntregaForm.rua || '',
        numero: sessao.enderecoEntregaForm.numero || '',
        complemento: sessao.enderecoEntregaForm.complemento || ''
      };
    } else {
      this.preencherEnderecoEntregaFromTexto(this.enderecoEntrega);
    }
    this.modoAtendimento = sessao.modoAtendimento || this.modoAtendimento;
    if (this.modoAtendimento !== 'Delivery' && this.modoAtendimento !== 'Retirada') {
      this.modoAtendimento = 'Retirada';
    }
    this.clienteAutenticado = Boolean(sessao.token && (sessao.email || sessao.anonimo));
    this.salvarSessaoCliente();
    if (this.clienteAutenticado) {
      this.iniciarAtualizacaoPedidos();
    }
  }

  salvarSessaoCliente(): void {
    this.enderecoEntrega = this.montarEnderecoEntrega();

    const sessao: ClienteSessao = {
      token: this.clienteToken || this.gerarClienteToken(),
      email: this.clienteEmail,
      nome: this.clienteNome,
      telefone: this.clienteTelefone,
      enderecoEntrega: this.enderecoEntrega,
      enderecoEntregaForm: this.enderecoEntregaForm,
      modoAtendimento: this.modoAtendimento,
      anonimo: this.clienteAnonimo
    };
    this.clienteToken = sessao.token;
    localStorage.setItem(this.clienteSessaoStorageKey, JSON.stringify(sessao));
  }

  private limparSessaoCliente(): void {
    localStorage.removeItem(this.clienteSessaoStorageKey);
    this.clienteToken = '';
    this.clienteEmail = '';
    this.clienteSenha = '';
    this.clienteNome = '';
    this.clienteTelefone = '';
    this.enderecoEntrega = '';
    this.enderecoEntregaForm = {
      cep: '',
      cidade: '',
      bairro: '',
      rua: '',
      numero: '',
      complemento: ''
    };
    this.clienteAnonimo = false;
    this.clienteAutenticado = false;
    this.pedidosCliente = [];
    this.statusPedidosCliente.clear();
    this.primeiraCargaPedidosCliente = true;
    this.pedidosClienteAtualizadoEm = null;
    this.pararAtualizacaoPedidos();
  }

  onCepChange(valor: string): void {
    this.enderecoEntregaForm.cep = formatarCep(valor);
  }

  onEmailOuCpfChange(valor: string): void {
    const texto = valor || '';
    const pareceDocumento = somenteDigitos(texto).length > 0 && /^[\d.\-\s]*$/.test(texto);
    this.clienteEmail = pareceDocumento ? formatarCpf(texto) : texto.trim().toLowerCase();
  }

  enderecoEntregaCompletoValido(): boolean {
    if (this.modoAtendimento !== 'Delivery') {
      return true;
    }

    return Boolean(
      cepValido(this.enderecoEntregaForm.cep)
      && this.enderecoEntregaForm.cidade.trim()
      && this.enderecoEntregaForm.bairro.trim()
      && enderecoMinimoValido(`${this.enderecoEntregaForm.rua} ${this.enderecoEntregaForm.numero}`)
      && this.enderecoEntregaForm.numero.trim()
    );
  }

  private montarEnderecoEntrega(): string {
    const cep = this.enderecoEntregaForm.cep.trim();
    const cidade = this.enderecoEntregaForm.cidade.trim();
    const bairro = this.enderecoEntregaForm.bairro.trim();
    const rua = this.enderecoEntregaForm.rua.trim();
    const numero = this.enderecoEntregaForm.numero.trim();
    const complemento = this.enderecoEntregaForm.complemento.trim();

    const base = [rua, numero, bairro, cidade].filter(Boolean).join(', ');
    const comCep = [base, cep ? `CEP ${cep}` : ''].filter(Boolean).join(' - ');
    return [comCep, complemento].filter(Boolean).join(' | ');
  }

  private preencherEnderecoEntregaFromTexto(texto?: string): void {
    if (!texto?.trim()) {
      return;
    }

    this.enderecoEntrega = texto;
    const partesComplemento = texto.split('|').map(parte => parte.trim());
    const semComplemento = partesComplemento[0] || '';
    const complemento = partesComplemento[1] || '';

    const cepMatch = semComplemento.match(/CEP\s*(\d{5}-?\d{3})/i);
    const cep = cepMatch?.[1] || '';
    const semCep = semComplemento.replace(/\s*-?\s*CEP\s*\d{5}-?\d{3}/i, '').trim();
    const partes = semCep.split(',').map(parte => parte.trim());

    this.enderecoEntregaForm = {
      rua: partes[0] || '',
      numero: partes[1] || '',
      bairro: partes[2] || '',
      cidade: partes[3] || '',
      cep,
      complemento
    };
  }

  private gerarClienteToken(): string {
    return `cliente-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  private mensagemErroLoginCliente(error: any): string {
    if (error?.status === 404) {
      return 'Reinicie o backend para habilitar a criacao de perfil.';
    }

    if (error?.status === 409) {
      return 'Perfil ja existe. Use Entrar.';
    }

    if (typeof error?.error === 'string' && error.error.trim()) {
      return error.error;
    }

    return this.modoLoginCliente === 'criar'
      ? 'Nao foi possivel criar o perfil.'
      : 'E-mail/CPF ou senha invalidos.';
  }

  private carregarPedidosCliente(atualizarMensagem = false): void {
    if (!this.clienteToken || this.lojaId <= 0) return;
    if (this.pedidosClienteAtualizando) return;

    this.pedidosClienteAtualizando = true;
    this.comTimeout<PedidoCliente[]>(`${this.apiBase}/Pedido/cliente/${encodeURIComponent(this.clienteToken)}?estabelecimentoId=${this.lojaId}`).subscribe({
      next: pedidos => {
        const todos = pedidos ?? [];

        // Encontrar pedidos com total zerado — remover da lista do cliente e notificar loja
        const pedidosZerados = todos.filter(p => Number(p.total ?? 0) <= 0 && !(p.status || '').toLowerCase().includes('recusado'));
        pedidosZerados.forEach(p => {
          // chamar API para recusar o pedido por falta de estoque — isso vai gerar motivoRecusa no pedido
          this.http.post(`${this.apiBase}/Pedido/${p.id}/recusar`, { estabelecimentoId: this.lojaId, motivoRecusa: 'Sem estoque' }).subscribe({
            next: () => {
              // ignorar resposta, será recarregado abaixo
            },
            error: err => console.warn('Erro notificando loja sobre pedido zerado:', err)
          });
        });

        // Exibir apenas pedidos com total maior que zero OR aqueles que já foram recusados/com motivo (para transparência)
        this.pedidosCliente = todos.filter(p => Number(p.total ?? 0) > 0 || (p.motivoRecusa && p.motivoRecusa.trim().length > 0));
        this.notificarMudancasPedidosCliente(this.pedidosCliente);
        this.pedidosClienteAtualizadoEm = new Date();
        this.pedidosClienteAtualizando = false;
        if (atualizarMensagem) {
          this.mensagemPedido = this.resumoPedidosCliente();
        }
        this.cdr.detectChanges();
      },
      error: error => {
        console.warn('Nao foi possivel carregar pedidos do cliente:', error);
        this.pedidosClienteAtualizando = false;
        this.cdr.detectChanges();
      }
    });
  }

  private notificarMudancasPedidosCliente(pedidos: PedidoCliente[]): void {
    const mudancas = pedidos.filter(pedido => {
      const statusAnterior = this.statusPedidosCliente.get(pedido.id);
      return statusAnterior && statusAnterior !== pedido.status;
    });

    pedidos.forEach(pedido => this.statusPedidosCliente.set(pedido.id, pedido.status));

    if (this.primeiraCargaPedidosCliente) {
      this.primeiraCargaPedidosCliente = false;
      return;
    }

    if (mudancas.length === 0) {
      return;
    }

    const ultimo = mudancas[0];
    this.mensagemPedido = `${ultimo.numero}: ${this.textoStatusPedido(ultimo)}.`;
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=');
      void audio.play();
    } catch {}
  }

  textoStatusPedido(pedido: PedidoCliente): string {
    const status = (pedido.status || '').toLowerCase();

    if (status.includes('aguardando')) {
      return 'Aguardando autorizacao da loja';
    }

    if (status.includes('recusado')) {
      return pedido.motivoRecusa?.trim()
        ? `Pedido recusado: ${pedido.motivoRecusa}`
        : 'Pedido recusado pela loja';
    }

    if (status.includes('pendente')) {
      return `Pedido aprovado. Tempo estimado: ${pedido.estimadoEmMinutos || 0} min`;
    }

    if (status.includes('preparo')) {
      return 'Pedido em preparo';
    }

    if (status.includes('pronto')) {
      return pedido.tipoEntrega === 'Delivery'
        ? 'Pedido pronto para sair para entrega'
        : 'Pedido pronto para retirada';
    }

    if (status.includes('saiu')) {
      return 'Pedido saiu para entrega';
    }

    if (status.includes('finalizado')) {
      return 'Pedido finalizado';
    }

    if (status.includes('cancelado')) {
      return 'Pedido cancelado';
    }

    return pedido.status;
  }

  private resumoPedidosCliente(): string {
    if (this.pedidosCliente.length === 0) {
      return '';
    }

    const ultimoPedido = this.pedidosCliente[0];
    return `Ultimo pedido ${ultimoPedido.numero}: ${this.textoStatusPedido(ultimoPedido)}.`;
  }

  private parseEndereco(endereco?: string | null): EnderecoDetalhado {
    const naoInformado = 'Nao informado';
    const completo = endereco?.trim() || naoInformado;

    if (!endereco?.trim()) {
      return {
        completo,
        rua: naoInformado,
        numero: naoInformado,
        bairro: naoInformado,
        cidade: naoInformado,
        cep: naoInformado
      };
    }

    const cepMatch = endereco.match(/\b\d{5}-?\d{3}\b/);
    const cep = cepMatch?.[0] ?? naoInformado;
    const semCep = cepMatch ? endereco.replace(cepMatch[0], '').replace(/\s{2,}/g, ' ') : endereco;
    const partes = semCep
      .split(',')
      .map(parte => parte.trim())
      .filter(Boolean);

    const rua = partes[0] || semCep.trim() || naoInformado;
    const numeroMatch = semCep.match(/(?:,\s*|\s)(\d{1,6}[A-Za-z]?)\b/);
    const numero = numeroMatch?.[1] ?? naoInformado;
    const bairro = partes[2] ?? partes[1] ?? naoInformado;
    const cidade = partes[3] ?? naoInformado;

    return {
      completo,
      rua,
      numero,
      bairro,
      cidade,
      cep
    };
  }

  private comTimeout<T>(url: string) {
    return this.http.get<T>(url).pipe(timeout(this.requestTimeoutMs));
  }
}
