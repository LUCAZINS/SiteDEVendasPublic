import { Route } from '@angular/router';
import { LoginComponent } from './pages/login.component';
import { CadastroEstabelecimentoComponent } from './pages/cadastro-estabelecimento.component';
import { DashboardComponent } from './pages/dashboard.component';
import { PedidosComponent } from './pages/pedidos.component';
import { ProdutosComponent, CategoriasComponent, ClientesComponent } from './pages/produtos.component';
import { ConfiguracoesComponent } from './pages/configuracoes.component';
import { PerfilComponent } from './pages/perfil.component';
import { AdminDashboardComponent } from './pages/admin/admin-dashboard.component';
import { AdminEstabelecimentosComponent } from './pages/admin/admin-estabelecimentos.component';
import { DevDashboardComponent } from './pages/dev/dev-dashboard.component';
import {
  FinanceiroComponent,
  RelatoriosComponent,
  PagamentosComponent,
  NotasFiscaisComponent
} from './pages/outras-paginas.component';
import { AdminGuard, DevGuard, EstabelecimentoGuard } from './guards/auth.guards';
import { ProdutosResolver } from './services/produtos.resolver';

export const routes: Route[] = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'cadastro-estabelecimento', component: CadastroEstabelecimentoComponent },

  // Admin routes
  { path: 'admin', component: AdminDashboardComponent, canActivate: [AdminGuard] },
  { path: 'admin/dashboard', component: AdminDashboardComponent, canActivate: [AdminGuard] },
  { path: 'admin/estabelecimentos', component: AdminEstabelecimentosComponent, canActivate: [AdminGuard] },

  // Dev routes
  { path: 'dev', component: DevDashboardComponent, canActivate: [DevGuard] },
  { path: 'dev/dashboard', component: DevDashboardComponent, canActivate: [DevGuard] },
  { path: 'dev/estabelecimentos', component: AdminEstabelecimentosComponent, canActivate: [DevGuard] },

  // Estabelecimento routes
  { path: 'dashboard', component: DashboardComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'pedidos', component: PedidosComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'produtos', component: ProdutosComponent, canActivate: [EstabelecimentoGuard], resolve: { produtosData: ProdutosResolver } },
  { path: 'categorias', component: CategoriasComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'clientes', component: ClientesComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'perfis', component: PerfilComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'financeiro', component: FinanceiroComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'relatorios', component: RelatoriosComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'pagamentos', component: PagamentosComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'notas-fiscais', component: NotasFiscaisComponent, canActivate: [EstabelecimentoGuard] },
  { path: 'configuracoes', component: ConfiguracoesComponent, canActivate: [EstabelecimentoGuard] },

  { path: '**', redirectTo: '/login' }
];
