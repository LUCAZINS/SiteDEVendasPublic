import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiService } from '../services/ui.service';
import { AuthService } from '../services/auth.service';
import { ProdutosService, CategoriasService, ClientesService } from '../services/produtos.service';
import { Produto, Categoria, Cliente, TamanhoProduto } from '../models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-produtos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Produtos</h1>
        <button class="btn primary" (click)="abrirModalAdicionar()">+ Novo Produto</button>
      </div>

      <div class="card filters">
        <input type="text" placeholder="Buscar produtos..." [(ngModel)]="busca" (ngModelChange)="filtrar()" />
        <select [(ngModel)]="categoriaFiltro" (ngModelChange)="filtrar()">
          <option value="">Todas as categorias</option>
          <option *ngFor="let cat of categorias" [value]="cat.id">{{ cat.nome }}</option>
        </select>
        <label>
          <input type="checkbox" [(ngModel)]="apenasAtivos" (ngModelChange)="filtrar()" />
          Apenas ativos
        </label>
      </div>

      <div class="grid produtos-grid">
        <div *ngFor="let produto of produtosFiltrados" class="produto-card card">
          <div class="produto-image" *ngIf="produto.imagem; else semImagem">
            <img [src]="produto.imagem" [alt]="produto.nome" />
          </div>
          <ng-template #semImagem>
            <div class="produto-image placeholder">
              <span>Sem imagem</span>
            </div>
          </ng-template>

          <div class="produto-header">
            <h3>{{ produto.nome }}</h3>
            <span class="status" [class.ativo]="produto.ativo">
              {{ produto.status }}
            </span>
          </div>
          <p class="descricao">{{ produto.descricao || 'Sem descrição cadastrada' }}</p>
          <p class="categoria">{{ produto.categoriaNome }}</p>
          <p class="preco">R$ {{ produto.preco | number: '1.2-2' }}</p>
          <div class="acoes">
            <button class="btn secondary" (click)="editar(produto)">Editar</button>
            <button class="btn danger" (click)="deletar(produto)">Deletar</button>
          </div>
        </div>
      </div>

      <!-- Modal para adicionar/editar produto -->
      <div *ngIf="mostrarModalProduto" class="modal-overlay" tabindex="0" (click)="fecharModalProduto()" (keydown.escape)="fecharModalProduto()">
        <div class="modal-card card modal-produto" (click)="$event.stopPropagation()">
          <div class="modal-topbar">
            <div>
              <p class="eyebrow">{{ modoEdicao ? 'Editar produto' : 'Novo produto' }}</p>
              <h2>{{ modoEdicao ? 'Atualizar produto' : 'Adicionar produto' }}</h2>
              <p>Configure todos os detalhes do produto para o catálogo.</p>
            </div>
            <button class="close-btn" type="button" (click)="fecharModalProduto()">✕</button>
          </div>

          <!-- Abas de navegação -->
          <div class="modal-tabs">
            <button 
              class="tab-button" 
              [class.active]="abaAtivaProduto === 'basico'"
              (click)="irParaAba('basico')"
            >
              <span class="tab-icon">ℹ️</span>
              <span class="tab-label">Básico</span>
            </button>
            <button 
              class="tab-button" 
              [class.active]="abaAtivaProduto === 'estoque'"
              (click)="irParaAba('estoque')"
            >
              <span class="tab-icon">📦</span>
              <span class="tab-label">Estoque</span>
            </button>
            <button 
              class="tab-button" 
              [class.active]="abaAtivaProduto === 'tamanhos'"
              (click)="irParaAba('tamanhos')"
            >
              <span class="tab-icon">📏</span>
              <span class="tab-label">Tamanhos</span>
            </button>
            <button 
              class="tab-button" 
              [class.active]="abaAtivaProduto === 'imagem'"
              (click)="irParaAba('imagem')"
            >
              <span class="tab-icon">🖼️</span>
              <span class="tab-label">Imagem</span>
            </button>
          </div>

          <div class="modal-body">
            <!-- Aba: Básico -->
            <div *ngIf="abaAtivaProduto === 'basico'" class="tab-content">
              <label class="field">
                <span>Nome do produto</span>
                <input 
                  type="text" 
                  [(ngModel)]="nomeProduto" 
                  (change)="validarNome()"
                  placeholder="Ex.: X-Burger" 
                  class="input-field"
                />
                <div class="form-error" *ngIf="errosValidacao.nome">{{ errosValidacao.nome }}</div>
                <small class="field-hint">Identifique claramente o produto</small>
              </label>

              <label class="field">
                <span>Descrição</span>
                <textarea 
                  [(ngModel)]="descricaoProduto" 
                  (change)="validarDescricao()"
                  placeholder="Descreva os ingredientes, sabor e características do produto..."
                  class="textarea-field"
                  rows="4"
                ></textarea>
                <div class="form-error" *ngIf="errosValidacao.descricao">{{ errosValidacao.descricao }}</div>
                <small class="field-hint">Mínimo 10 caracteres para uma boa descrição</small>
              </label>

              <label class="field">
                <span>Categoria</span>
                <select 
                  [(ngModel)]="categoriaProduto" 
                  (change)="validarCategoria()"
                  class="select-field"
                >
                  <option value="">Selecione uma categoria</option>
                  <option *ngFor="let cat of categorias" [value]="cat.nome">{{ cat.nome }}</option>
                </select>
                <div class="form-error" *ngIf="errosValidacao.categoria">{{ errosValidacao.categoria }}</div>
              </label>

              <label class="field">
                <span>Status do produto</span>
                <div class="status-radio-group">
                  <label class="radio-option">
                    <input 
                      type="radio" 
                      [value]="'Ativo'" 
                      [(ngModel)]="statusProduto"
                      name="status"
                    />
                    <span>✓ Ativo</span>
                  </label>
                  <label class="radio-option">
                    <input 
                      type="radio" 
                      [value]="'Desativado'" 
                      [(ngModel)]="statusProduto"
                      name="status"
                    />
                    <span>✕ Desativado</span>
                  </label>
                </div>
              </label>
            </div>

            <!-- Aba: Estoque -->
            <div *ngIf="abaAtivaProduto === 'estoque'" class="tab-content">
              <div class="field-group-2cols">
                <label class="field">
                  <span>Preço de custo</span>
                  <div class="price-input-wrapper">
                    <span class="currency">R$</span>
                    <input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      [(ngModel)]="precoCustoProduto" 
                      (change)="validarPrecos()"
                      placeholder="0.00" 
                      class="input-field"
                    />
                  </div>
                  <div class="form-error" *ngIf="errosValidacao.precoDeCusto">{{ errosValidacao.precoDeCusto }}</div>
                  <small class="field-hint">Quanto você paga por {{ unidadeSelecionada.nome.toLowerCase() }}</small>
                </label>
                <label class="field">
                  <span>Preço de venda</span>
                  <div class="price-input-wrapper">
                    <span class="currency">R$</span>
                    <input 
                      type="number" 
                      min="0" 
                      step="0.01" 
                      [(ngModel)]="precoVendaProduto" 
                      (change)="validarPrecos()"
                      placeholder="0.00" 
                      class="input-field"
                    />
                  </div>
                  <div class="form-error" *ngIf="errosValidacao.precoDeVenda">{{ errosValidacao.precoDeVenda }}</div>
                  <small class="field-hint">Preço mostrado no cardápio</small>
                </label>
              </div>

              <div class="margem-lucro" *ngIf="precoCustoProduto > 0 && precoVendaProduto > 0">
                <p>Margem de lucro: <strong>{{ ((precoVendaProduto - precoCustoProduto) / precoCustoProduto * 100).toFixed(1) }}%</strong></p>
              </div>

              <div class="field-group-2cols">
                <label class="field">
                  <span>{{ rotuloQuantidadeEstoque }}</span>
                  <input 
                    type="number" 
                    min="0" 
                    step="1" 
                    [(ngModel)]="quantidadeProduto" 
                    (change)="validarEstoque()"
                    [placeholder]="placeholderQuantidade" 
                    class="input-field"
                  />
                  <div class="form-error" *ngIf="errosValidacao.quantidade">{{ errosValidacao.quantidade }}</div>
                  <small class="field-hint">{{ dicaQuantidade }}</small>
                </label>
                <label class="field">
                  <span>Estoque mínimo</span>
                  <input 
                    type="number" 
                    min="0" 
                    step="1" 
                    [(ngModel)]="estoqueMinimoProduto" 
                    (change)="validarEstoque()"
                    [placeholder]="placeholderQuantidade" 
                    class="input-field"
                  />
                  <div class="form-error" *ngIf="errosValidacao.estoqueMinimo">{{ errosValidacao.estoqueMinimo }}</div>
                  <small class="field-hint">Aviso quando o estoque chegar neste valor</small>
                </label>
              </div>

              <label class="field">
                <span>Unidade de medida</span>
                <div class="unit-grid">
                  <button
                    type="button"
                    class="unit-option"
                    *ngFor="let unidade of unidadesMedida"
                    [class.active]="unidadeMedidaProduto === unidade.valor"
                    (click)="selecionarUnidadeProduto(unidade.valor)"
                  >
                    <strong>{{ unidade.sigla }}</strong>
                    <span>{{ unidade.nome }}</span>
                  </button>
                </div>
              </label>
            </div>

            <!-- Aba: Tamanhos -->
            <div *ngIf="abaAtivaProduto === 'tamanhos'" class="tab-content">
              <div class="field tamanhos-field">
                <div class="field-header">
                  <span>Tamanhos e consumo</span>
                  <div class="field-actions">
                    <button type="button" class="btn secondary btn-sm" (click)="aplicarUnidadeNosTamanhos()">
                      Aplicar unidade
                    </button>
                    <button type="button" class="btn primary btn-sm" (click)="adicionarTamanho()">
                      + Adicionar tamanho
                    </button>
                  </div>
                </div>

                <!-- Cabeçalho da tabela de tamanhos -->
                <div *ngIf="tamanhosProduto.length > 0" class="tamanho-header">
                  <div class="col-nome">Nome do tamanho</div>
                  <div class="col-consumo">Qtd. consumida</div>
                  <div class="col-unidade">Unidade</div>
                  <div class="col-preco">Preço adicional</div>
                  <div class="col-acao"></div>
                </div>

                <!-- Linhas de tamanhos -->
                <div *ngFor="let tamanho of tamanhosProduto; let i = index" class="tamanho-row">
                  <div class="tamanho-field-wrapper">
                    <div class="col-nome">
                      <input
                        type="text"
                        placeholder="Ex.: Pequeno, Médio, Grande"
                        [(ngModel)]="tamanhosProduto[i].nome"
                        [ngModelOptions]="{ standalone: true }"
                        class="input-field"
                      />
                      <small class="field-hint">Identifique este tamanho</small>
                    </div>
                    <div class="col-consumo">
                      <input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        [(ngModel)]="tamanhosProduto[i].consumoQuantidade"
                        [ngModelOptions]="{ standalone: true }"
                        class="input-field"
                      />
                      <small class="field-hint">Quanto sai do estoque</small>
                    </div>
                    <div class="col-unidade">
                      <select [(ngModel)]="tamanhosProduto[i].unidadeMedida" [ngModelOptions]="{ standalone: true }" class="select-field">
                        <option *ngFor="let unidade of unidadesMedida" [ngValue]="unidade.valor">{{ unidade.sigla }}</option>
                      </select>
                      <small class="field-hint">Medida</small>
                    </div>
                    <div class="col-preco">
                      <div class="price-input-wrapper">
                        <span class="currency">R$</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          [(ngModel)]="tamanhosProduto[i].precoAdional"
                          [ngModelOptions]="{ standalone: true }"
                          class="input-field"
                        />
                      </div>
                      <small class="field-hint">Valor a mais</small>
                    </div>
                    <div class="col-acao">
                      <button type="button" class="btn danger btn-sm" (click)="removerTamanho(i)">✕</button>
                    </div>
                  </div>
                </div>

                <div class="helper-text" *ngIf="tamanhosProduto.length === 0">
                  <p>📌 Adicione tamanhos para controlar a quantidade consumida de cada variação.</p>
                  <p><small>Exemplo: Um produto de 500g pode ter tamanhos "Pequeno" (250g), "Médio" (500g), "Grande" (1kg)</small></p>
                </div>
              </div>
            </div>

            <!-- Aba: Imagem -->
            <div *ngIf="abaAtivaProduto === 'imagem'" class="tab-content">
              <label class="field upload-field">
                <span>Imagem do produto</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  (change)="onImagemProdutoSelecionada($event)" 
                  class="file-input"
                />
                <div class="upload-hint">
                  <p>💡 Clique para selecionar uma imagem</p>
                  <small>Recomendamos imagens de no mínimo 400x400px</small>
                </div>
              </label>

              <div class="preview-box" *ngIf="previewImagemProduto || produtoEditando?.imagem">
                <img [src]="previewImagemProduto || produtoEditando?.imagem || ''" alt="Pré-visualização do produto" />
              </div>
            </div>

            <div class="form-error global-error" *ngIf="erroProduto">
              <span>⚠️</span> {{ erroProduto }}
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn secondary" (click)="fecharModalProduto()">Cancelar</button>
            <button 
              type="button" 
              class="btn primary" 
              [disabled]="salvandoProduto || !formularioValido" 
              (click)="salvarProduto()"
            >
              {{ salvandoProduto ? '⏳ Salvando...' : (modoEdicao ? '💾 Salvar alterações' : '✓ Criar produto') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Modal de confirmação para produto duplicado -->
      <div *ngIf="mostrarModalConfirmacaoProduto" class="modal-overlay" tabindex="0" (click)="cancelarSalvamentoProduto()" (keydown.escape)="cancelarSalvamentoProduto()">
        <div class="modal-card card" (click)="$event.stopPropagation()">
          <div class="modal-topbar">
            <div>
              <p class="eyebrow">Produto já existe</p>
              <h2>Produto com mesmo nome encontrado</h2>
              <p>Já existe um produto com o mesmo nome nesta categoria. Deseja salvar mesmo assim?</p>
            </div>
            <button class="close-btn" type="button" (click)="cancelarSalvamentoProduto()">✕</button>
          </div>

          <div class="modal-body">
            <div class="produto-existente">
              <div class="produto-image" *ngIf="produtoDuplicado?.imagem; else semImagemDuplicado">
                <img [src]="produtoDuplicado?.imagem" [alt]="produtoDuplicado?.nome" />
              </div>
              <ng-template #semImagemDuplicado>
                <div class="produto-image placeholder">
                  <span>Sem imagem</span>
                </div>
              </ng-template>

              <div class="produto-info">
                <h3>{{ produtoDuplicado?.nome }}</h3>
                <p class="categoria">{{ produtoDuplicado?.categoriaNome }}</p>
                <p class="preco">R$ {{ produtoDuplicado?.preco | number: '1.2-2' }}</p>
                <p class="status" [class.ativo]="produtoDuplicado?.ativo">
                  {{ produtoDuplicado?.status }}
                </p>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn secondary" (click)="cancelarSalvamentoProduto()">Cancelar</button>
            <button type="button" class="btn primary" (click)="confirmarSalvamentoProduto()">Salvar mesmo assim</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrl: './produtos.component.scss'
})
export class ProdutosComponent implements OnInit, OnDestroy {
  private readonly ui = inject(UiService);
  private readonly auth = inject(AuthService);
  private readonly produtosService = inject(ProdutosService);
  private readonly categoriasService = inject(CategoriasService);
  private destroy$ = new Subject<void>();
  

  produtos: Produto[] = [];
  produtosFiltrados: Produto[] = [];
  categorias: Categoria[] = [];
  carregandoProdutos = false;
  carregandoCategorias = false;
  busca = '';
  categoriaFiltro = '';
  apenasAtivos = false;
  private estabelecimentoId = 0;
  readonly unidadesMedida = [
    { valor: 0, nome: 'Unidade', sigla: 'un', dica: 'Use para itens contados: lata, garrafa, salgado, combo.' },
    { valor: 1, nome: 'Gramas', sigla: 'g', dica: 'Use para estoque fracionado por peso. Ex.: 1000g.' },
    { valor: 2, nome: 'Quilos', sigla: 'kg', dica: 'Use quando o estoque ja e controlado em quilos inteiros.' },
    { valor: 3, nome: 'Mililitros', sigla: 'ml', dica: 'Use para bebidas, caldas e insumos liquidos. Ex.: 2000ml.' },
    { valor: 4, nome: 'Litros', sigla: 'L', dica: 'Use quando o estoque ja e controlado em litros inteiros.' },
    { valor: 5, nome: 'Porcao', sigla: 'porc.', dica: 'Use para porcoes prontas ou preparos separados.' },
    { valor: 6, nome: 'Caixa', sigla: 'cx', dica: 'Use quando o estoque baixa por caixa.' },
    { valor: 7, nome: 'Pacote', sigla: 'pct', dica: 'Use quando o estoque baixa por pacote.' }
  ];

  // Modal produto
  mostrarModalProduto = false;
  modoEdicao = false;
  produtoEditando: Produto | null = null;
  nomeProduto = '';
  descricaoProduto = '';
  categoriaProduto = '';
  precoCustoProduto = 0;
  precoVendaProduto = 0;
  quantidadeProduto = 0;
  estoqueMinimoProduto = 0;
  unidadeMedidaProduto = 0;
  statusProduto: 'Ativo' | 'Desativado' = 'Ativo';
  tamanhosProduto: TamanhoProduto[] = [];
  imagemProduto: File | null = null;
  previewImagemProduto = '';
  salvandoProduto = false;
  carregandoEdicao = false;
  erroProduto = '';

  // Modal de confirmação produto duplicado
  mostrarModalConfirmacaoProduto = false;
  produtoDuplicado: Produto | null = null;
  forcarSalvarProduto = false;

  // Modal de confirmação categoria duplicada
  mostrarModalConfirmacaoCategoria = false;
  categoriaDuplicada: Categoria | null = null;

  // Controle de abas e validação do formulário
  abaAtivaProduto: 'basico' | 'estoque' | 'tamanhos' | 'imagem' = 'basico';
  errosValidacao = {
    nome: '',
    descricao: '',
    categoria: '',
    precoDeCusto: '',
    precoDeVenda: '',
    quantidade: '',
    estoqueMinimo: ''
  };

  ngOnInit(): void {
    this.produtosService.getProdutos$().pipe(takeUntil(this.destroy$)).subscribe(p => {
      this.produtos = p;
      this.filtrar();
    });

    this.categoriasService.getCategorias$().pipe(takeUntil(this.destroy$)).subscribe(c => {
      this.categorias = c;
    });

    // Tentar carregar imediatamente usando a sessão atual (se já restaurada)
    const sessaoAtual = this.auth.getSessao();
    const idAtual = sessaoAtual?.estabelecimentoId ?? 0;
    if (idAtual > 0) {
      this.estabelecimentoId = idAtual;
      this.carregarDadosDoEstabelecimento(this.estabelecimentoId);
    }

    // E também reagir a futuras restaurações de sessão
    this.auth.getSessao$().pipe(takeUntil(this.destroy$)).subscribe(sessao => {
      const id = sessao?.estabelecimentoId ?? 0;
      if (id > 0 && id !== this.estabelecimentoId) {
        this.estabelecimentoId = id;
        this.carregarDadosDoEstabelecimento(this.estabelecimentoId);
      } else if (id > 0 && this.produtos.length === 0) {
        this.carregarDadosDoEstabelecimento(id);
      }
    });
  }

  private carregarDadosDoEstabelecimento(estabelecimentoId: number): void {
    this.carregandoProdutos = true;
    this.carregandoCategorias = true;

    this.produtosService.carregarProdutos(estabelecimentoId)
      .catch(() => null)
      .finally(() => {
        this.carregandoProdutos = false;
      });

    this.categoriasService.carregarCategorias(estabelecimentoId)
      .catch(() => null)
      .finally(() => {
        this.carregandoCategorias = false;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get unidadeSelecionada(): { valor: number; nome: string; sigla: string; dica: string } {
    return this.unidadesMedida.find(unidade => unidade.valor === Number(this.unidadeMedidaProduto)) ?? this.unidadesMedida[0];
  }

  get rotuloQuantidadeEstoque(): string {
    return `Quantidade em estoque (${this.unidadeSelecionada.sigla})`;
  }

  get rotuloEstoqueMinimo(): string {
    return `Estoque minimo (${this.unidadeSelecionada.sigla})`;
  }

  get placeholderQuantidade(): string {
    const exemplos: Record<number, string> = {
      0: 'Ex.: 12',
      1: 'Ex.: 1000',
      2: 'Ex.: 5',
      3: 'Ex.: 2000',
      4: 'Ex.: 2',
      5: 'Ex.: 20',
      6: 'Ex.: 3',
      7: 'Ex.: 10'
    };

    return exemplos[this.unidadeSelecionada.valor] ?? '0';
  }

  get dicaQuantidade(): string {
    return this.unidadeSelecionada.dica;
  }

  filtrar(): void {
    let filtered = this.produtos;

    if (this.busca) {
      filtered = filtered.filter(p => p.nome.toLowerCase().includes(this.busca.toLowerCase()));
    }

    if (this.categoriaFiltro) {
      const categoriaSelecionada = this.categorias.find(c => c.id == Number(this.categoriaFiltro));
      if (categoriaSelecionada) {
        filtered = filtered.filter(p => p.categoriaNome === categoriaSelecionada.nome);
      }
    }

    if (this.apenasAtivos) {
      filtered = filtered.filter(p => p.ativo);
    }

    this.produtosFiltrados = filtered;
  }

  abrirModalAdicionar(): void {
    this.mostrarModalProduto = true;
    this.modoEdicao = false;
    this.produtoEditando = null;
    this.limparFormularioProduto();
    this.tamanhosProduto = [this.criarTamanhoVazio()];
    setTimeout(() => {
      const overlay = document.querySelector('.modal-overlay') as HTMLElement | null;
      overlay?.focus();
    }, 0);
  }

  async editar(produto: Produto): Promise<void> {
    this.modoEdicao = true;
    this.erroProduto = '';
    this.carregandoEdicao = true;

    this.mostrarModalProduto = true;
    this.produtoEditando = produto;
    this.nomeProduto = produto.nome;
    this.descricaoProduto = produto.descricao;
    this.categoriaProduto = produto.categoriaNome;
    this.precoCustoProduto = produto.precoDeCusto ?? 0;
    this.precoVendaProduto = produto.preco;
    this.quantidadeProduto = produto.quantidade ?? 0;
    this.estoqueMinimoProduto = produto.estoqueMinimo ?? 0;
    this.unidadeMedidaProduto = produto.unidadeMedida ?? 0;
    this.statusProduto = produto.status;
    this.imagemProduto = null;
    this.previewImagemProduto = produto.imagem || '';
    this.tamanhosProduto = this.normalizarTamanhos(produto.tamanhos);

    setTimeout(() => {
      const overlay = document.querySelector('.modal-overlay') as HTMLElement | null;
      overlay?.focus();
    }, 0);

    try {
      const estabelecimentoParaBuscar = produto.estabelecimentoId && produto.estabelecimentoId > 0 ? produto.estabelecimentoId : this.estabelecimentoId;
      const detalhe = await this.produtosService.getProdutoById(produto.id, estabelecimentoParaBuscar);
      this.produtoEditando = detalhe;
      this.nomeProduto = detalhe.nome;
      this.descricaoProduto = detalhe.descricao;
      this.categoriaProduto = detalhe.categoriaNome;
      this.precoCustoProduto = detalhe.precoDeCusto ?? 0;
      this.precoVendaProduto = detalhe.preco;
      this.quantidadeProduto = detalhe.quantidade ?? 0;
      this.estoqueMinimoProduto = detalhe.estoqueMinimo ?? 0;
      this.unidadeMedidaProduto = detalhe.unidadeMedida ?? 0;
      this.statusProduto = detalhe.status;
      this.imagemProduto = null;
      this.previewImagemProduto = detalhe.imagem || '';
      this.tamanhosProduto = this.normalizarTamanhos(detalhe.tamanhos);
    } catch (err) {
      // Mantém os dados já carregados da lista, caso o GET detalhe falhe.
      console.error('Erro ao carregar detalhes do produto:', err);
    } finally {
      this.carregandoEdicao = false;
    }
  }

  fecharModalProduto(): void {
    this.mostrarModalProduto = false;
    this.limparFormularioProduto();
  }

  private limparFormularioProduto(): void {
    this.nomeProduto = '';
    this.descricaoProduto = '';
    this.categoriaProduto = '';
    this.precoCustoProduto = 0;
    this.precoVendaProduto = 0;
    this.quantidadeProduto = 0;
    this.estoqueMinimoProduto = 0;
    this.unidadeMedidaProduto = 0;
    this.statusProduto = 'Ativo';
    this.tamanhosProduto = [];
    this.imagemProduto = null;
    if (this.previewImagemProduto) {
      try { URL.revokeObjectURL(this.previewImagemProduto); } catch {}
    }
    this.previewImagemProduto = '';
    this.erroProduto = '';
    this.modoEdicao = false;
    this.produtoEditando = null;
  }

  onImagemProdutoSelecionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0] ?? null;

    if (this.previewImagemProduto) {
      URL.revokeObjectURL(this.previewImagemProduto);
      this.previewImagemProduto = '';
    }

    this.imagemProduto = arquivo;
    if (arquivo) {
      this.previewImagemProduto = URL.createObjectURL(arquivo);
    }
  }

  adicionarTamanho(): void {
    this.tamanhosProduto = [...this.tamanhosProduto, this.criarTamanhoVazio()];
  }

  removerTamanho(index: number): void {
    this.tamanhosProduto = this.tamanhosProduto.filter((_, i) => i !== index);
    if (this.tamanhosProduto.length === 0) {
      this.tamanhosProduto = [this.criarTamanhoVazio()];
    }
  }

  selecionarUnidadeProduto(unidade: number): void {
    this.unidadeMedidaProduto = unidade;
  }

  aplicarUnidadeNosTamanhos(): void {
    this.tamanhosProduto = this.tamanhosProduto.map(tamanho => ({
      ...tamanho,
      unidadeMedida: this.unidadeMedidaProduto
    }));
  }

  private criarTamanhoVazio(): TamanhoProduto {
    return {
      id: 0,
      nome: '',
      consumoQuantidade: 0,
      unidadeMedida: this.unidadeMedidaProduto,
      precoAdional: 0
    };
  }

  private normalizarTamanhos(tamanhos?: TamanhoProduto[] | null): TamanhoProduto[] {
    const lista = (tamanhos || []).map(t => ({
      id: Number(t?.id ?? 0),
      nome: String(t?.nome ?? ''),
      consumoQuantidade: Number((t as any)?.consumoQuantidade ?? 0),
      unidadeMedida: Number((t as any)?.unidadeMedida ?? 0),
      precoAdional: Number((t as any)?.precoAdional ?? (t as any)?.precoDeVenda ?? 0)
    }));

    return lista.length > 0 ? lista : [this.criarTamanhoVazio()];
  }

  private tamanhosValidos(): TamanhoProduto[] {
    return this.tamanhosProduto
      .map(tamanho => ({
        ...tamanho,
        nome: String(tamanho.nome ?? '').trim(),
        consumoQuantidade: Number(tamanho.consumoQuantidade ?? 0),
        unidadeMedida: Number(tamanho.unidadeMedida ?? this.unidadeMedidaProduto),
        precoAdional: Number(tamanho.precoAdional ?? 0)
      }))
      .filter(tamanho => tamanho.nome.length > 0);
  }

  private validarTamanhosProduto(): string | null {
    for (const tamanho of this.tamanhosValidos()) {
      if (tamanho.consumoQuantidade <= 0) {
        return `Informe a quantidade consumida do tamanho "${tamanho.nome}".`;
      }

      if (tamanho.precoAdional < 0) {
        return `Preco adicional do tamanho "${tamanho.nome}" nao pode ser negativo.`;
      }
    }

    return null;
  }

  // Validação em tempo real
  validarNome(): void {
    if (!this.nomeProduto.trim()) {
      this.errosValidacao.nome = 'Nome do produto é obrigatório';
    } else if (this.nomeProduto.length < 3) {
      this.errosValidacao.nome = 'Nome deve ter pelo menos 3 caracteres';
    } else {
      this.errosValidacao.nome = '';
    }
  }

  validarDescricao(): void {
    if (!this.descricaoProduto.trim()) {
      this.errosValidacao.descricao = 'Descrição é obrigatória';
    } else if (this.descricaoProduto.length < 10) {
      this.errosValidacao.descricao = 'Descrição deve ter pelo menos 10 caracteres';
    } else {
      this.errosValidacao.descricao = '';
    }
  }

  validarCategoria(): void {
    this.errosValidacao.categoria = !this.categoriaProduto ? 'Selecione uma categoria' : '';
  }

  validarPrecos(): void {
    if (this.precoCustoProduto <= 0) {
      this.errosValidacao.precoDeCusto = 'Preço de custo deve ser maior que zero';
    } else {
      this.errosValidacao.precoDeCusto = '';
    }

    if (this.precoVendaProduto <= 0) {
      this.errosValidacao.precoDeVenda = 'Preço de venda deve ser maior que zero';
    } else if (this.precoVendaProduto < this.precoCustoProduto) {
      this.errosValidacao.precoDeVenda = 'Preço de venda não pode ser menor que o custo';
    } else {
      this.errosValidacao.precoDeVenda = '';
    }
  }

  validarEstoque(): void {
    if (this.quantidadeProduto < 0) {
      this.errosValidacao.quantidade = 'Quantidade não pode ser negativa';
    } else {
      this.errosValidacao.quantidade = '';
    }

    if (this.estoqueMinimoProduto < 0) {
      this.errosValidacao.estoqueMinimo = 'Estoque mínimo não pode ser negativo';
    } else {
      this.errosValidacao.estoqueMinimo = '';
    }
  }

  get formularioValido(): boolean {
    this.validarNome();
    this.validarDescricao();
    this.validarCategoria();
    this.validarPrecos();
    this.validarEstoque();
    
    return Object.values(this.errosValidacao).every(erro => erro === '') && this.validarTamanhosProduto() === null;
  }

  irParaAba(aba: 'basico' | 'estoque' | 'tamanhos' | 'imagem'): void {
    this.abaAtivaProduto = aba;
  }

  async salvarProduto(): Promise<void> {
    this.erroProduto = '';
    const eraEdicao = this.modoEdicao;

    if (!this.nomeProduto.trim()) {
      this.erroProduto = 'Informe o nome do produto.';
      return;
    }

    if (!this.categoriaProduto) {
      this.erroProduto = 'Selecione uma categoria.';
      return;
    }

    if (this.precoCustoProduto <= 0 || this.precoVendaProduto <= 0) {
      this.erroProduto = 'Preços devem ser maiores que zero.';
      return;
    }

    if (this.quantidadeProduto < 0) {
      this.erroProduto = 'Quantidade não pode ser negativa.';
      return;
    }

    if (this.estoqueMinimoProduto < 0) {
      this.erroProduto = 'Estoque minimo nao pode ser negativo.';
      return;
    }

    const erroTamanho = this.validarTamanhosProduto();
    if (erroTamanho) {
      this.erroProduto = erroTamanho;
      return;
    }

    if (this.estabelecimentoId <= 0) {
      this.erroProduto = 'Não foi possível identificar o estabelecimento logado.';
      return;
    }

    // Verificar se já existe um produto com o mesmo nome (apenas para criação)
    if (!eraEdicao && !this.forcarSalvarProduto) {
      const produtoExistente = this.produtos.find(p =>
        p.nome.toLowerCase() === this.nomeProduto.trim().toLowerCase() &&
        p.categoriaNome === this.categoriaProduto
      );

      if (produtoExistente) {
        this.mostrarModalConfirmacaoProduto = true;
        this.produtoDuplicado = produtoExistente;
        return;
      }
    }

    await this.executarSalvamentoProduto(eraEdicao);
  }

  private async executarSalvamentoProduto(eraEdicao: boolean): Promise<void> {
    this.salvandoProduto = true;
    try {
      const tamanhos = this.tamanhosValidos();
      if (eraEdicao && this.produtoEditando) {
        await this.produtosService.atualizarProduto({
          id: this.produtoEditando.id,
          estabelecimentoId: this.estabelecimentoId,
          categoriaNome: this.categoriaProduto,
          nome: this.nomeProduto.trim(),
          descricao: this.descricaoProduto,
          precoDeCusto: this.precoCustoProduto,
          precoDeVenda: this.precoVendaProduto,
          quantidade: this.quantidadeProduto,
          estoqueMinimo: this.estoqueMinimoProduto,
          unidadeMedida: this.unidadeMedidaProduto,
          status: this.statusProduto,
          tamanhos,
          imagem: this.imagemProduto
        });
      } else {
        await this.produtosService.adicionarProduto({
          estabelecimentoId: this.estabelecimentoId,
          categoriaNome: this.categoriaProduto,
          nome: this.nomeProduto.trim(),
          descricao: this.descricaoProduto,
          precoDeCusto: this.precoCustoProduto,
          precoDeVenda: this.precoVendaProduto,
          quantidade: this.quantidadeProduto,
          estoqueMinimo: this.estoqueMinimoProduto,
          unidadeMedida: this.unidadeMedidaProduto,
          status: this.statusProduto,
          tamanhos,
          imagem: this.imagemProduto
        });
      }

      setTimeout(() => {
        this.ui.mostrarToast(eraEdicao ? 'Produto atualizado com sucesso!' : 'Produto criado com sucesso!', 'sucesso');
      }, 0);
      this.fecharModalProduto();

      // Forçar reload completo após salvar para garantir tela atualizada e modal fechado
      setTimeout(() => {
        window.location.reload();
      }, 150);
    } catch (error: any) {
      this.erroProduto = error?.error || error?.error?.mensagem || 'Erro ao salvar produto';
    } finally {
      this.salvandoProduto = false;
    }
  }

  async confirmarSalvamentoProduto(): Promise<void> {
    this.forcarSalvarProduto = true;
    this.mostrarModalConfirmacaoProduto = false;
    await this.salvarProduto();
    this.forcarSalvarProduto = false;
    this.produtoDuplicado = null;
  }

  cancelarSalvamentoProduto(): void {
    this.mostrarModalConfirmacaoProduto = false;
    this.produtoDuplicado = null;
    this.forcarSalvarProduto = false;
  }

  async deletar(produto: Produto): Promise<void> {
    const confirmado = await this.ui.confirmar('Deletar Produto', `Tem certeza que deseja deletar "${produto.nome}"?`);
    if (confirmado) {
      try {
        await this.produtosService.deletarProduto(produto.id, this.estabelecimentoId);
        this.ui.mostrarToast('Produto deletado com sucesso!', 'sucesso');
        setTimeout(() => {
          window.location.reload();
        }, 150);
      } catch (error: any) {
        this.ui.mostrarToast('Erro ao deletar produto', 'erro');
      }
    }
  }
}

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container categorias-page">
      <section class="hero">
        <div>
          <p class="eyebrow">Catálogo</p>
          <h1>Categorias</h1>
          <p>Organize o cardápio com imagens, edição rápida e exclusão segura.</p>
        </div>

        <button class="btn primary hero-action" (click)="abrirModalAdicionar()">+ Nova categoria</button>
      </section>

      <section class="stats-row">
        <article class="stat-card">
          <span>Cadastro total</span>
          <strong>{{ categorias.length }}</strong>
        </article>
        <article class="stat-card accent">
          <span>Com foto</span>
          <strong>{{ categoriasComFoto }}</strong>
        </article>
        <article class="stat-card muted">
          <span>Sem foto</span>
          <strong>{{ categoriasSemFoto }}</strong>
        </article>
      </section>

      <section *ngIf="categorias.length === 0" class="empty-state card">
        <div *ngIf="!carregandoCategorias" class="empty-state-content">
          <div class="empty-illustration">📂</div>
          <h3>Nenhuma categoria cadastrada</h3>
          <p>Crie a primeira categoria para organizar o catálogo com foto.</p>
          <button class="btn primary" (click)="abrirModalAdicionar()">Criar primeira categoria</button>
        </div>
        <div *ngIf="carregandoCategorias" class="loading-state">
          <p>Carregando categorias...</p>
        </div>
      </section>

      <section *ngIf="categorias.length > 0" class="grid categorias-grid">
        <div *ngIf="carregandoCategorias" class="loading-overlay card">
          <p>Atualizando...</p>
        </div>
        <article *ngFor="let cat of categorias" class="categoria-card card">
          <div class="cover" [class.placeholder]="!cat.imagemUrl">
            <img *ngIf="cat.imagemUrl; else placeholderCategoria" [src]="cat.imagemUrl" [alt]="cat.nome" />
            <ng-template #placeholderCategoria>
              <span>Sem foto</span>
            </ng-template>
          </div>

          <div class="cat-body">
            <div class="cat-info">
              <h3>{{ cat.nome }}</h3>
              <p>{{ cat.imagemUrl ? 'Categoria com imagem cadastrada' : 'Ainda sem imagem' }}</p>
            </div>

            <div class="acoes">
              <button class="btn secondary" (click)="editar(cat)">Editar</button>
              <button class="btn danger" (click)="deletar(cat)">Excluir</button>
            </div>
          </div>
        </article>
      </section>

      <div *ngIf="mostrarModalCategoria" class="modal-overlay" tabindex="0" (click)="fecharModalAdicionar()" (keydown.escape)="fecharModalAdicionar()">
        <div class="modal-card card" (click)="$event.stopPropagation()">
          <div class="modal-topbar">
            <div>
              <p class="eyebrow">{{ modoEdicao ? 'Editar categoria' : 'Nova categoria' }}</p>
              <h2>{{ modoEdicao ? 'Atualizar categoria' : 'Adicionar categoria' }}</h2>
              <p>Inclua uma foto para deixar a aba mais visual e fácil de navegar.</p>
            </div>
            <button class="close-btn" type="button" (click)="fecharModalAdicionar()">✕</button>
          </div>

          <div class="modal-body">
            <label class="field">
              <span>Nome da categoria</span>
              <input type="text" [(ngModel)]="nomeCategoria" placeholder="Ex.: Lanches" />
            </label>

            <label class="field upload-field">
              <span>Foto da categoria</span>
              <input type="file" accept="image/*" (change)="onImagemSelecionada($event)" />
            </label>

            <div class="preview-box" *ngIf="previewImagemCategoria || categoriaEditando?.imagemUrl">
              <img [src]="previewImagemCategoria || categoriaEditando?.imagemUrl || ''" alt="Pré-visualização da categoria" />
            </div>

            <div class="helper-text">
              A imagem será enviada para o catálogo e exibida no card da categoria.
            </div>

            <div class="form-error" *ngIf="erroCategoria">{{ erroCategoria }}</div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn secondary" (click)="fecharModalAdicionar()">Cancelar</button>
            <button type="button" class="btn primary" [disabled]="salvandoCategoria" (click)="salvarCategoria()">
              {{ salvandoCategoria ? 'Salvando...' : (modoEdicao ? 'Salvar alterações' : 'Salvar categoria') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrl: './categorias.component.scss'
})
export class CategoriasComponent implements OnInit, OnDestroy {
  private readonly ui = inject(UiService);
  private readonly auth = inject(AuthService);
  private readonly categoriasService = inject(CategoriasService);
  private destroy$ = new Subject<void>();
  private readonly cd = inject(ChangeDetectorRef);

  categorias: Categoria[] = [];
  carregandoCategorias = false;
  mostrarModalCategoria = false;
  nomeCategoria = '';
  imagemCategoria: File | null = null;
  previewImagemCategoria = '';
  salvandoCategoria = false;
  erroCategoria = '';
  modoEdicao = false;

  // Modal de confirmação categoria duplicada
  mostrarModalConfirmacaoCategoria = false;
  categoriaDuplicada: Categoria | null = null;
  categoriaEditando: Categoria | null = null;
  private estabelecimentoId = 0;

  get categoriasComFoto(): number {
    return this.categorias.filter(c => !!c.imagemUrl).length;
  }

  get categoriasSemFoto(): number {
    return this.categorias.filter(c => !c.imagemUrl).length;
  }

  ngOnInit(): void {
    this.categoriasService.getCategorias$().pipe(takeUntil(this.destroy$)).subscribe(c => {
      this.categorias = c;
      try { this.cd.detectChanges(); } catch {}
    });
    this.categoriasService.getCarregandoCategorias$().pipe(takeUntil(this.destroy$)).subscribe(c => {
      this.carregandoCategorias = c;
      try { this.cd.detectChanges(); } catch {}
    });

    // Tentar carregar imediatamente usando a sessão atual (se já restaurada)
    const sessaoAtual = this.auth.getSessao();
    const idAtual = sessaoAtual?.estabelecimentoId ?? 0;
    if (idAtual > 0) {
      this.estabelecimentoId = idAtual;
      this.categoriasService.carregarCategorias(this.estabelecimentoId).catch(err => {
        this.ui.mostrarToast('Erro ao carregar categorias', 'erro');
      });
    }

    // E também reagir a futuras restaurações de sessão
    this.auth.getSessao$().pipe(takeUntil(this.destroy$)).subscribe(sessao => {
      const id = sessao?.estabelecimentoId ?? 0;
      if (id > 0 && id !== this.estabelecimentoId) {
        this.estabelecimentoId = id;
        this.categoriasService.carregarCategorias(this.estabelecimentoId).catch(err => {
          this.ui.mostrarToast('Erro ao carregar categorias', 'erro');
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  abrirModalAdicionar(): void {
    this.mostrarModalCategoria = true;
    this.modoEdicao = false;
    this.categoriaEditando = null;
    this.nomeCategoria = '';
    this.imagemCategoria = null;
    this.previewImagemCategoria = '';
    this.erroCategoria = '';
    setTimeout(() => {
      const overlay = document.querySelector('.modal-overlay') as HTMLElement | null;
      overlay?.focus();
    }, 0);
  }

  fecharModalAdicionar(): void {
    this.mostrarModalCategoria = false;
    this.nomeCategoria = '';
    this.imagemCategoria = null;
    if (this.previewImagemCategoria) {
      try { URL.revokeObjectURL(this.previewImagemCategoria); } catch {}
    }
    this.previewImagemCategoria = '';
    this.erroCategoria = '';
    this.modoEdicao = false;
    this.categoriaEditando = null;
  }

  onImagemSelecionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    const arquivo = input.files?.[0] ?? null;

    if (this.previewImagemCategoria) {
      URL.revokeObjectURL(this.previewImagemCategoria);
      this.previewImagemCategoria = '';
    }

    this.imagemCategoria = arquivo;
    if (arquivo) {
      this.previewImagemCategoria = URL.createObjectURL(arquivo);
    }
  }

  async salvarCategoria(): Promise<void> {
    this.erroCategoria = '';
    const eraEdicao = this.modoEdicao;

    if (!this.nomeCategoria.trim()) {
      this.erroCategoria = 'Informe o nome da categoria.';
      return;
    }

    if (this.estabelecimentoId <= 0) {
      this.erroCategoria = 'Não foi possível identificar o estabelecimento logado.';
      return;
    }

    // Verificar se já existe uma categoria com o mesmo nome (apenas para criação)
    if (!eraEdicao) {
      const categoriaExistente = this.categorias.find(c =>
        c.nome.toLowerCase() === this.nomeCategoria.trim().toLowerCase()
      );

      if (categoriaExistente) {
        this.mostrarModalConfirmacaoCategoria = true;
        this.categoriaDuplicada = categoriaExistente;
        return;
      }
    }

    await this.executarSalvamentoCategoria(eraEdicao);
  }

  private async executarSalvamentoCategoria(eraEdicao: boolean): Promise<void> {
    this.salvandoCategoria = true;
    try {
      if (eraEdicao && this.categoriaEditando) {
        await this.categoriasService.atualizarCategoria({
          id: this.categoriaEditando.id,
          estabelecimentoId: this.estabelecimentoId,
          nome: this.nomeCategoria.trim(),
          imagem: this.imagemCategoria
        });
      } else {
        await this.categoriasService.adicionarCategoria({
          estabelecimentoId: this.estabelecimentoId,
          nome: this.nomeCategoria.trim(),
          imagem: this.imagemCategoria
        });
      }

      await this.categoriasService.carregarCategorias(this.estabelecimentoId);
      setTimeout(() => {
        this.ui.mostrarToast(eraEdicao ? 'Categoria atualizada com sucesso!' : 'Categoria criada com sucesso!', 'sucesso');
      }, 0);
      this.fecharModalAdicionar();

      // Forca um "F5" para garantir estado sincronizado apos salvar.
      setTimeout(() => {
        window.location.reload();
      }, 150);
    } catch (error: any) {
      this.erroCategoria = error?.error || error?.error?.mensagem || 'Erro ao salvar categoria';
    } finally {
      this.salvandoCategoria = false;
    }
  }

  confirmarSalvamentoCategoria(): void {
    this.mostrarModalConfirmacaoCategoria = false;
    this.executarSalvamentoCategoria(false);
  }

  cancelarSalvamentoCategoria(): void {
    this.mostrarModalConfirmacaoCategoria = false;
    this.categoriaDuplicada = null;
  }

  editar(categoria: Categoria): void {
    this.modoEdicao = true;
    this.categoriaEditando = categoria;
    this.mostrarModalCategoria = true;
    this.nomeCategoria = categoria.nome;
    this.imagemCategoria = null;
    this.previewImagemCategoria = '';
    this.erroCategoria = '';
    setTimeout(() => {
      const overlay = document.querySelector('.modal-overlay') as HTMLElement | null;
      overlay?.focus();
    }, 0);
  }

  async deletar(categoria: Categoria): Promise<void> {
    const confirmado = await this.ui.confirmar('Deletar Categoria', `Tem certeza que deseja deletar "${categoria.nome}"?`);
    if (confirmado) {
      try {
        await this.categoriasService.deletarCategoria(categoria.id);
        // Atualiza a lista a partir do servidor quando tivermos estabelecimentoId
        if (this.estabelecimentoId > 0) {
          await this.categoriasService.carregarCategorias(this.estabelecimentoId);
        } else {
          // remove localmente para feedback imediato
          this.categorias = this.categorias.filter(c => c.id !== categoria.id);
          try { this.cd.detectChanges(); } catch {}
        }
        setTimeout(() => this.ui.mostrarToast('Categoria excluída com sucesso!', 'sucesso'), 0);
      } catch (error: any) {
        const msg = error?.error?.mensagem || error?.message || 'Erro ao excluir categoria';
        console.error('Erro ao deletar categoria:', error);
        this.ui.mostrarToast(msg, 'erro');
      }
    }
  }
}

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="clientes-page">
      <section class="hero card">
        <div>
          <p class="eyebrow">Gestão do estabelecimento</p>
          <h1>Clientes</h1>
          <p class="subtitle">Consulte os clientes cadastrados, edite observações e mantenha o histórico organizado.</p>
        </div>

        <div class="hero-metrics">
          <div class="metric">
            <span class="metric-label">Total</span>
            <strong>{{ totalClientes }}</strong>
          </div>
          <div class="metric">
            <span class="metric-label">Com observação</span>
            <strong>{{ clientesComObservacao }}</strong>
          </div>
          <div class="metric accent">
            <span class="metric-label">Filtrados</span>
            <strong>{{ clientesFiltrados.length }}</strong>
          </div>
        </div>
      </section>

      <section class="card filtros-card">
        <div class="search-box">
          <span>🔎</span>
          <input type="text" placeholder="Buscar por nome, telefone ou observação..." [(ngModel)]="busca" (ngModelChange)="filtrar()" />
        </div>
        <button type="button" class="btn secondary" (click)="recarregar()">Atualizar</button>
      </section>

      <section class="card table-card">
        <div class="table-header">
          <h2>Lista de clientes</h2>
          <span>{{ clientesFiltrados.length }} registros</span>
        </div>

        <div class="table-scroll">
          <table class="clientes-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th>Observação</th>
                <th>Pedidos</th>
                <th>Total Gasto</th>
                <th>Primeiro Pedido</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let cliente of clientesFiltrados">
                <td class="nome">
                  <strong>{{ cliente.nome || 'Cliente anônimo' }}</strong>
                  <small *ngIf="cliente.email">{{ cliente.email }}</small>
                </td>
                <td>{{ cliente.telefone || '-' }}</td>
                <td>
                  <span class="note-pill" [class.empty]="!cliente.observacao">
                    {{ cliente.observacao || 'Sem observação' }}
                  </span>
                </td>
                <td class="center">{{ cliente.pedidosRealizados }}</td>
                <td class="valor">R$ {{ cliente.totalGasto | number: '1.2-2' }}</td>
                <td>{{ cliente.dataPrimeiraPedido | date: 'dd/MM/yyyy' }}</td>
                <td>
                  <div class="row-actions">
                    <button type="button" class="btn secondary" (click)="editarObservacao(cliente)">Editar</button>
                    <button type="button" class="btn danger" (click)="removerCliente(cliente)">Excluir</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="empty-state" *ngIf="clientesFiltrados.length === 0">
          <strong>Nenhum cliente encontrado</strong>
          <span>Experimente outro termo de busca ou aguarde novos cadastros.</span>
        </div>
      </section>
    </div>
  `,
  styleUrl: './clientes.component.scss'
})
export class ClientesComponent implements OnInit, OnDestroy {
  private readonly clientesService = inject(ClientesService);
  private readonly auth = inject(AuthService);
  private readonly ui = inject(UiService);
  private destroy$ = new Subject<void>();

  clientes: Cliente[] = [];
  clientesFiltrados: Cliente[] = [];
  busca = '';
  estabelecimentoId = 0;

  get totalClientes(): number {
    return this.clientes.length;
  }

  get clientesComObservacao(): number {
    return this.clientes.filter(cliente => !!String(cliente.observacao ?? '').trim()).length;
  }

  ngOnInit(): void {
    this.clientesService.getClientes$().pipe(takeUntil(this.destroy$)).subscribe(c => {
      this.clientes = c;
      this.filtrar();
    });

    this.estabelecimentoId = this.auth.getSessao()?.estabelecimentoId ?? 0;
    if (this.estabelecimentoId > 0) {
      this.clientesService.carregarClientes(this.estabelecimentoId).catch(error => {
        console.error('Erro ao carregar clientes:', error);
      });
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  filtrar(): void {
    if (this.busca) {
      const termo = this.busca.toLowerCase();
      this.clientesFiltrados = this.clientes.filter(c =>
        String(c.nome ?? '').toLowerCase().includes(termo) ||
        String(c.telefone ?? '').toLowerCase().includes(termo) ||
        String(c.observacao ?? '').toLowerCase().includes(termo)
      );
    } else {
      this.clientesFiltrados = this.clientes;
    }
  }

  async recarregar(): Promise<void> {
    if (this.estabelecimentoId <= 0) {
      return;
    }

    try {
      await this.clientesService.carregarClientes(this.estabelecimentoId);
      this.ui.mostrarToast('Clientes atualizados', 'sucesso');
    } catch (error) {
      console.error('Erro ao recarregar clientes:', error);
      this.ui.mostrarToast('Erro ao atualizar clientes', 'erro');
    }
  }

  async editarObservacao(cliente: Cliente): Promise<void> {
    const novo = window.prompt('Observação do cliente:', cliente.observacao ?? '');
    if (novo === null || this.estabelecimentoId <= 0) {
      return;
    }

    try {
      await this.clientesService.atualizarCliente(cliente.id, {
        id: cliente.id,
        estabelecimentoId: this.estabelecimentoId,
        observacao: novo
      } as any);
      this.ui.mostrarToast('Observação atualizada', 'sucesso');
    } catch (error) {
      console.error('Erro ao atualizar observação:', error);
      this.ui.mostrarToast('Erro ao atualizar observação', 'erro');
    }
  }

  async removerCliente(cliente: Cliente): Promise<void> {
    if (this.estabelecimentoId <= 0) {
      return;
    }

    const confirmado = await this.ui.confirmar('Remover cliente', `Deseja remover ${cliente.nome ?? 'este cliente'}?`);
    if (!confirmado) {
      return;
    }

    try {
      await this.clientesService.deletarCliente(cliente.id, this.estabelecimentoId);
      this.ui.mostrarToast('Cliente removido', 'sucesso');
    } catch (error) {
      console.error('Erro ao remover cliente:', error);
      this.ui.mostrarToast('Erro ao remover cliente', 'erro');
    }
  }
}
