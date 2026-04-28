import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UiService } from '../services/ui.service';
import { AuthService } from '../services/auth.service';
import { ProdutosService, CategoriasService, ClientesService } from '../services/produtos.service';
import { Produto, Categoria, Cliente } from '../models';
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
          <div class="produto-header">
            <h3>{{ produto.nome }}</h3>
            <span class="status" [class.ativo]="produto.ativo">
              {{ produto.ativo ? '✓' : '✕' }}
            </span>
          </div>
          <p class="descricao">{{ produto.descricao }}</p>
          <p class="categoria">{{ produto.categoriaNome }}</p>
          <p class="preco">R$ {{ produto.preco | number: '1.2-2' }}</p>
          <div class="acoes">
            <button class="btn secondary" (click)="editar(produto)">Editar</button>
            <button class="btn danger" (click)="deletar(produto)">Deletar</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrl: './produtos.component.scss'
})
export class ProdutosComponent implements OnInit, OnDestroy {
  private readonly ui = inject(UiService);
  private readonly produtosService = inject(ProdutosService);
  private readonly categoriasService = inject(CategoriasService);
  private destroy$ = new Subject<void>();
  

  produtos: Produto[] = [];
  produtosFiltrados: Produto[] = [];
  categorias: Categoria[] = [];
  carregandoCategorias = false;
  busca = '';
  categoriaFiltro = '';
  apenasAtivos = false;

  ngOnInit(): void {
    this.produtosService.getProdutos$().pipe(takeUntil(this.destroy$)).subscribe(p => {
      this.produtos = p;
      this.filtrar();
    });

    this.categoriasService.getCategorias$().pipe(takeUntil(this.destroy$)).subscribe(c => {
      this.categorias = c;
    });

    this.produtosService.carregarProdutos(1);
    this.categoriasService.carregarCategorias(1);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  filtrar(): void {
    let filtered = this.produtos;

    if (this.busca) {
      filtered = filtered.filter(p => p.nome.toLowerCase().includes(this.busca.toLowerCase()));
    }

    if (this.categoriaFiltro) {
      filtered = filtered.filter(p => p.categoriaId == Number(this.categoriaFiltro));
    }

    if (this.apenasAtivos) {
      filtered = filtered.filter(p => p.ativo);
    }

    this.produtosFiltrados = filtered;
  }

  abrirModalAdicionar(): void {
    this.ui.mostrarToast('TODO: Implementar modal de novo produto', 'info');
  }

  editar(produto: Produto): void {
    this.ui.mostrarToast('TODO: Implementar edição de produto', 'info');
  }

  async deletar(produto: Produto): Promise<void> {
    const confirmado = await this.ui.confirmar('Deletar Produto', `Tem certeza que deseja deletar "${produto.nome}"?`);
    if (confirmado) {
      await this.produtosService.deletarProduto(produto.id);
      this.ui.mostrarToast('Produto deletado', 'sucesso');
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
    <div class="container">
      <div class="section-header">
        <h1>Clientes</h1>
      </div>

      <div class="card filters">
        <input type="text" placeholder="Buscar clientes..." [(ngModel)]="busca" (ngModelChange)="filtrar()" />
      </div>

      <div class="card">
        <table class="clientes-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Telefone</th>
              <th>Pedidos</th>
              <th>Total Gasto</th>
              <th>Primeiro Pedido</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let cliente of clientesFiltrados">
              <td class="nome">{{ cliente.nome }}</td>
              <td>{{ cliente.telefone }}</td>
              <td class="center">{{ cliente.pedidosRealizados }}</td>
              <td class="valor">R$ {{ cliente.totalGasto | number: '1.2-2' }}</td>
              <td>{{ cliente.dataPrimeiraPedido | date: 'dd/MM/yyyy' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styleUrl: './clientes.component.scss'
})
export class ClientesComponent implements OnInit, OnDestroy {
  private readonly clientesService = inject(ClientesService);
  private destroy$ = new Subject<void>();

  clientes: Cliente[] = [];
  clientesFiltrados: Cliente[] = [];
  busca = '';

  ngOnInit(): void {
    this.clientesService.getClientes$().pipe(takeUntil(this.destroy$)).subscribe(c => {
      this.clientes = c;
      this.filtrar();
    });
    this.clientesService.carregarClientes(1);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  filtrar(): void {
    if (this.busca) {
      this.clientesFiltrados = this.clientes.filter(c => c.nome.toLowerCase().includes(this.busca.toLowerCase()));
    } else {
      this.clientesFiltrados = this.clientes;
    }
  }
}
