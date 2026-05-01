import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { EstabelecimentoService } from '../services/estabelecimento.service';
import { UiService } from '../services/ui.service';
import { LoginResponse } from '../models';
import { emailValido } from '../utils/validacao-br';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container">
      <div class="section-header">
        <h1>Gerenciar Perfis</h1>
        <p class="subtitle">Atualize o seu usuário e visualize os perfis disponíveis.</p>
      </div>

      <div class="grid">
        <section class="card profile-card">
          <h2>Informações do Usuário</h2>

          <div class="form-group">
            <label>Nome</label>
            <input type="text" [(ngModel)]="form.nome" />
          </div>

          <div class="form-group">
            <label>E-mail</label>
            <input type="email" [(ngModel)]="form.email" (blur)="normalizarEmail()" />
          </div>

          <div class="form-group">
            <label>Senha atual</label>
            <input type="password" [(ngModel)]="form.senhaAtual" placeholder="••••••••" />
          </div>

          <div class="form-group">
            <label>Nova senha</label>
            <input type="password" [(ngModel)]="form.novaSenha" placeholder="••••••••" />
          </div>

          <button class="btn primary large" (click)="salvarPerfil()">
            💾 Salvar mudanças
          </button>
        </section>

        <section class="card access-card">
          <h2>Perfis de Acesso</h2>
          <p>Gerencie os tipos de acesso e acompanhe os perfis disponíveis para a sua equipe.</p>

          <ul class="profile-list">
            <li *ngFor="let item of perfis">
              <div class="profile-item-info">
                <strong>{{ item.nome }}</strong>
                <p>{{ item.descricao }}</p>
              </div>
              <button class="btn small secondary" type="button" (click)="editarPerfil(item)">
                Editar
              </button>
            </li>
          </ul>

          <button class="btn secondary large" type="button" (click)="adicionarPerfil()">
            + Adicionar perfil
          </button>
        </section>
      </div>
    </div>
  `,
  styleUrl: './perfil.component.scss'
})
export class PerfilComponent implements OnInit, OnDestroy {
  private readonly estabelecimento = inject(EstabelecimentoService);
  private readonly ui = inject(UiService);
  private destroy$ = new Subject<void>();

  sessao: LoginResponse | null = null;
  form = {
    nome: '',
    email: '',
    senhaAtual: '',
    novaSenha: ''
  };

  perfis = [
    { nome: 'Administrador', descricao: 'Acesso total ao painel do estabelecimento.' },
    { nome: 'Atendente', descricao: 'Gerencia pedidos, clientes e pagamentos.' },
    { nome: 'Cozinha', descricao: 'Visualiza pedidos e atualiza o status de preparo.' }
  ];

  ngOnInit(): void {
    this.estabelecimento.getSessao$().pipe(takeUntil(this.destroy$)).subscribe(sessao => {
      this.sessao = sessao;
      if (sessao) {
        this.form.nome = sessao.nome;
        this.form.email = sessao.email;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  salvarPerfil(): void {
    if (!this.sessao) {
      this.ui.mostrarToast('Não há sessão ativa no momento.', 'erro');
      return;
    }

    if (!emailValido(this.form.email)) {
      this.ui.mostrarToast('Informe um e-mail valido.', 'erro');
      return;
    }

    this.estabelecimento.atualizarSessao({
      nome: this.form.nome || this.sessao.nome,
      email: this.form.email || this.sessao.email
    });

    this.ui.mostrarToast('Perfil atualizado com sucesso!', 'sucesso');
  }

  normalizarEmail(): void {
    this.form.email = this.form.email.trim().toLowerCase();
  }

  editarPerfil(item: { nome: string; descricao: string }): void {
    this.ui.mostrarToast(`A edição do perfil '${item.nome}' estará disponível em breve.`, 'info');
  }

  adicionarPerfil(): void {
    this.ui.mostrarToast('Adicionar perfil estará disponível em breve.', 'info');
  }
}
