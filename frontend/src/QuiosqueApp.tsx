import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  addPurchase,
  configureEstablishment,
  deleteClient,
  deleteProduct,
  finalizePurchase,
  getCart,
  getClients,
  getEstablishment,
  getEstablishments,
  getHistory,
  getProducts,
  loginDevManual,
  loginWithGoogle,
  resetEstablishmentAccess,
  saveClient,
  saveProduct,
  updateActiveOrderStatus,
  updateEstablishmentData,
  updateEstablishmentStatus,
  updateOrderStatus
} from './api';
import type {
  AccessType,
  AdminEstablishmentUpdateFormState,
  Client,
  ClientFormState,
  Establishment,
  EstablishmentSetupFormState,
  EstablishmentStatus,
  GoogleLoginResponse,
  HistoryItem,
  OrderItem,
  OrderStatus,
  Product,
  ProductFormState,
  ProductUnit,
  PurchaseFormState
} from './types';

type RouteArea = 'home' | 'dev' | 'estabelecimento' | 'cliente';
type DevStatusFilter = 'all' | EstablishmentStatus;

const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
  '681578151566-u2subimkdlh0fv00jmohaqfpi0doeso1.apps.googleusercontent.com';
const SESSION_KEY = 'quiosque_access_session';
const CUSTOMER_CART_PREFIX = 'quiosque_customer_cart_';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const orderStatusLabels: Record<OrderStatus, string> = {
  0: 'Pedido feito',
  1: 'Em andamento',
  2: 'Em rota de entrega',
  3: 'Finalizado',
  4: 'Cancelado',
  5: 'Entregue',
  6: 'Aprovado',
  7: 'Recusado',
  8: 'Preparando',
  9: 'Pronto para retirada'
};

const establishmentStatusLabels: Record<EstablishmentStatus, string> = {
  0: 'Pendente',
  1: 'Aprovado',
  2: 'Reprovado'
};

const unitLabels: Record<ProductUnit, string> = {
  0: 'Unidade',
  1: 'Gramas',
  2: 'Quilos',
  3: 'Mililitros',
  4: 'Litros',
  5: 'Porção',
  6: 'Caixa',
  7: 'Pacote'
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
          renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
          prompt: () => void;
        };
      };
    };
  }
}

let googleIdentityScriptPromise: Promise<void> | null = null;

function ensureGoogleIdentityScript() {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (!googleIdentityScriptPromise) {
    googleIdentityScriptPromise = new Promise((resolve, reject) => {
      const existing = document.getElementById('google-identity-services');
      if (existing) {
        const timer = window.setInterval(() => {
          if (window.google?.accounts?.id) {
            window.clearInterval(timer);
            resolve();
          }
        }, 100);
        return;
      }

      const script = document.createElement('script');
      script.id = 'google-identity-services';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Nao foi possivel carregar o Google Identity Services.'));
      document.head.appendChild(script);
    });
  }

  return googleIdentityScriptPromise;
}

function getRouteFromPath(pathname: string): RouteArea {
  if (pathname.startsWith('/dev')) {
    return 'dev';
  }

  if (pathname.startsWith('/estabelecimento')) {
    return 'estabelecimento';
  }

  if (pathname.startsWith('/cliente')) {
    return 'cliente';
  }

  return 'home';
}

function saveSession(session: GoogleLoginResponse | null) {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

function loadSession() {
  const saved = localStorage.getItem(SESSION_KEY);
  if (!saved) {
    return null;
  }

  try {
    return JSON.parse(saved) as GoogleLoginResponse;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString('pt-BR');
}

function isToday(value: string) {
  const date = new Date(value);
  const today = new Date();
  return date.toDateString() === today.toDateString();
}

function isThisWeek(value: string) {
  const date = new Date(value);
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return date >= start && date < end;
}

function isThisMonth(value: string) {
  const date = new Date(value);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function isThisYear(value: string) {
  return new Date(value).getFullYear() === new Date().getFullYear();
}

function saleValue(item: HistoryItem) {
  return item.quantidade * item.valorUnitario;
}

function groupBy<T, K extends string | number>(items: T[], selector: (item: T) => K) {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const key = selector(item);
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  return map;
}

function sumByDay(items: HistoryItem[]) {
  return items.reduce((accumulator, item) => {
    const day = new Date(item.dataVenda).getDay();
    accumulator[day] += saleValue(item);
    return accumulator;
  }, [0, 0, 0, 0, 0, 0, 0]);
}

function sumByMonth(items: HistoryItem[]) {
  return items.reduce((accumulator, item) => {
    const month = new Date(item.dataVenda).getMonth();
    accumulator[month] += saleValue(item);
    return accumulator;
  }, Array(12).fill(0));
}

function sumByMonthDay(items: HistoryItem[]) {
  return items.reduce((accumulator, item) => {
    const day = new Date(item.dataVenda).getDate() - 1;
    accumulator[day] += saleValue(item);
    return accumulator;
  }, Array(31).fill(0));
}

function maxValue(values: number[]) {
  return Math.max(...values, 1);
}

function isDevAccess(tipoAcesso: AccessType) {
  return tipoAcesso === 0 || tipoAcesso === 'Dev';
}

function isEstablishmentAccess(tipoAcesso: AccessType) {
  return tipoAcesso === 1 || tipoAcesso === 'Estabelecimento';
}

function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    ensureGoogleIdentityScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google?.accounts?.id) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              onCredential(response.credential);
            }
          }
        });

        ref.current.innerHTML = '';
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'filled_black',
          size: 'large',
          text: 'signin_with',
          shape: 'pill',
          width: 320
        });
      })
      .catch(() => {
        if (!cancelled) {
          ref.current?.replaceChildren();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [onCredential]);

  return <div ref={ref} className="google-button-host" />;
}

function HomePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="home-shell">
      <section className="hero-card">
        <p className="eyebrow">Quiosque Admin</p>
        <h1>Controle do quiosque, pedidos e vendas em um único sistema</h1>
        <p className="hero-copy">
          Acesso separado para DEV, estabelecimento e cliente, com aprovação, estoque, histórico e relatórios.
        </p>

        <div className="hero-actions">
          <button type="button" onClick={() => onNavigate('/dev')}>
            Entrar como DEV
          </button>
          <button type="button" className="secondary" onClick={() => onNavigate('/estabelecimento')}>
            Entrar como estabelecimento
          </button>
          <button type="button" className="secondary" onClick={() => onNavigate('/cliente')}>
            Área do cliente
          </button>
        </div>
      </section>
    </div>
  );
}

function LoginPage({
  area,
  onLogin,
  onBack,
  onCancel
}: {
  area: 'dev' | 'estabelecimento';
  onLogin: (response: GoogleLoginResponse) => void;
  onBack: () => void;
  onCancel: () => void;
}) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualPassword, setManualPassword] = useState('');

  async function handleCredential(credential: string) {
    setError('');
    setMessage('Validando conta Google...');

    try {
      const response = await loginWithGoogle(credential);

      if (area === 'dev' && !isDevAccess(response.tipoAcesso)) {
        setError('Este e-mail nao tem acesso ao painel DEV.');
        setMessage('');
        return;
      }

      if (area === 'estabelecimento' && !isEstablishmentAccess(response.tipoAcesso)) {
        setError('Use o painel DEV para essa conta.');
        setMessage('');
        return;
      }

      onLogin(response);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao autenticar com Google.');
      setMessage('');
    }
  }

  async function handleManualDevLogin(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('Validando credenciais DEV...');

    try {
      const response = await loginDevManual(manualEmail, manualPassword);
      onLogin(response);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha no login manual DEV.');
      setMessage('');
    }
  }

  return (
    <div className="login-screen">
      <section className="login-card">
        <p className="eyebrow">Acesso protegido</p>
        <h1>{area === 'dev' ? 'Entrar como administrador DEV' : 'Entrar como estabelecimento'}</h1>
        <p className="sidebar-copy">
          {area === 'dev'
            ? 'Somente o e-mail de administração principal libera essa área.'
            : 'O cadastro precisa ser aprovado pelo DEV antes de abrir o painel completo.'}
        </p>

        {area === 'dev' && (
          <form className="form-grid" onSubmit={handleManualDevLogin}>
            <label>
              E-mail DEV
              <input
                type="email"
                value={manualEmail}
                onChange={(event) => setManualEmail(event.target.value)}
                placeholder="seu-email-dev@gmail.com"
              />
            </label>

            <label>
              Senha DEV
              <input
                type="password"
                value={manualPassword}
                onChange={(event) => setManualPassword(event.target.value)}
                placeholder="Sua senha manual"
              />
            </label>

            <button type="submit">Entrar com e-mail e senha</button>
          </form>
        )}

        <GoogleButton onCredential={handleCredential} />

        {(message || error) && (
          <section className="alerts">
            {message && <div className="alert success">{message}</div>}
            {error && <div className="alert error">{error}</div>}
          </section>
        )}

        <div className="hero-actions compact">
          <button type="button" className="secondary" onClick={onBack}>
            Voltar
          </button>
          <button type="button" className="secondary" onClick={onCancel}>
            Sair
          </button>
        </div>
      </section>
    </div>
  );
}

function DevDashboard({
  session,
  onLogout
}: {
  session: GoogleLoginResponse;
  onLogout: () => void;
}) {
  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [statusFilter, setStatusFilter] = useState<DevStatusFilter>('all');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [form, setForm] = useState<AdminEstablishmentUpdateFormState>({
    nome: '',
    email: '',
    googleId: '',
    telefone: '',
    endereco: '',
    horarioFuncionamento: '',
    imagem: null
  });

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const list = await getEstablishments(session.email, statusFilter === 'all' ? undefined : statusFilter);
      setEstablishments(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao carregar estabelecimentos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [statusFilter]);

  function openEdit(item: Establishment) {
    setSelectedId(item.id);
    setForm({
      nome: item.nome,
      email: item.email,
      googleId: item.googleId,
      telefone: item.telefone ?? '',
      endereco: item.endereco ?? '',
      horarioFuncionamento: item.horarioFuncionamento ?? '',
      imagem: null
    });
  }

  async function handleStatusChange(id: number, status: EstablishmentStatus) {
    try {
      await updateEstablishmentStatus(id, session.email, status);
      setMessage('Status atualizado com sucesso.');
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao alterar status.');
    }
  }

  async function handleReset(id: number) {
    try {
      await resetEstablishmentAccess(id, session.email);
      setMessage('Acesso resetado.');
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao resetar acesso.');
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedId) {
      return;
    }

    try {
      await updateEstablishmentData(selectedId, session.email, form);
      setMessage('Dados do estabelecimento atualizados.');
      setSelectedId(null);
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao salvar estabelecimento.');
    }
  }

  return (
    <div className="workspace-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">Painel DEV</p>
          <h1>Administrador principal</h1>
          <p className="sidebar-copy">{session.email}</p>
        </div>

        <button type="button" className="secondary" onClick={onLogout}>
          Sair
        </button>

        <label>
          Filtrar status
          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value === 'all' ? 'all' : (Number(event.target.value) as EstablishmentStatus))
            }
          >
            <option value="all">Todos</option>
            <option value={0}>Pendente</option>
            <option value={1}>Aprovado</option>
            <option value={2}>Reprovado</option>
          </select>
        </label>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Administração</p>
            <h2>Estabelecimentos cadastrados</h2>
          </div>
          <div className="topbar-status">{loading ? 'Carregando' : 'Pronto'}</div>
        </header>

        {(message || error) && (
          <section className="alerts">
            {message && <div className="alert success">{message}</div>}
            {error && <div className="alert error">{error}</div>}
          </section>
        )}

        <section className="stats-grid">
          <article className="stat-card">
            <span>Total</span>
            <strong>{establishments.length}</strong>
          </article>
          <article className="stat-card">
            <span>Pendentes</span>
            <strong>{establishments.filter((item) => item.status === 0).length}</strong>
          </article>
          <article className="stat-card">
            <span>Aprovados</span>
            <strong>{establishments.filter((item) => item.status === 1).length}</strong>
          </article>
          <article className="stat-card">
            <span>Reprovados</span>
            <strong>{establishments.filter((item) => item.status === 2).length}</strong>
          </article>
        </section>

        <section className="two-columns">
          <article className="panel full">
            <div className="panel-head">
              <h3>Cadastro e aprovação</h3>
              <p>Aprovar, reprovar, editar e resetar acessos.</p>
            </div>

            <div className="table-list scrollable">
              {establishments.map((item) => (
                <div key={item.id} className="list-row stack">
                  <div>
                    <strong>{item.nome}</strong>
                    <p>
                      {item.email} • {item.telefone || 'Sem telefone'}
                    </p>
                    <p>
                      Status: <span className={`pill status-${item.status}`}>{establishmentStatusLabels[item.status]}</span>
                      {item.configuracaoInicialConcluida ? ' • Configurado' : ' • Configuração pendente'}
                    </p>
                  </div>

                  <div className="row-actions">
                    <button type="button" className="ghost" onClick={() => openEdit(item)}>
                      Editar
                    </button>
                    <button type="button" onClick={() => void handleStatusChange(item.id, 1)}>
                      Aprovar
                    </button>
                    <button type="button" className="danger" onClick={() => void handleStatusChange(item.id, 2)}>
                      Reprovar
                    </button>
                    <button type="button" className="secondary" onClick={() => void handleReset(item.id)}>
                      Resetar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="panel">
            <div className="panel-head">
              <h3>{selectedId ? 'Editar estabelecimento' : 'Selecione um item'}</h3>
              <p>Atualização administrativa de dados.</p>
            </div>

            {selectedId ? (
              <form className="form-grid" onSubmit={handleSubmit}>
                <label>
                  Nome
                  <input value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} />
                </label>
                <label>
                  E-mail
                  <input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                </label>
                <label>
                  Google Id
                  <input value={form.googleId} onChange={(event) => setForm({ ...form, googleId: event.target.value })} />
                </label>
                <label>
                  Telefone
                  <input value={form.telefone} onChange={(event) => setForm({ ...form, telefone: event.target.value })} />
                </label>
                <label>
                  Endereço
                  <input value={form.endereco} onChange={(event) => setForm({ ...form, endereco: event.target.value })} />
                </label>
                <label>
                  Horário
                  <input value={form.horarioFuncionamento} onChange={(event) => setForm({ ...form, horarioFuncionamento: event.target.value })} />
                </label>
                <label className="span-2">
                  Imagem
                  <input type="file" accept="image/*" onChange={(event) => setForm({ ...form, imagem: event.target.files?.[0] ?? null })} />
                </label>

                <button type="submit">Salvar</button>
                <button type="button" className="secondary" onClick={() => setSelectedId(null)}>
                  Cancelar
                </button>
              </form>
            ) : (
              <div className="empty-state">Escolha um estabelecimento para editar.</div>
            )}
          </article>
        </section>
      </main>
    </div>
  );
}

function EstablishmentWorkspace({
  session,
  onLogout
}: {
  session: GoogleLoginResponse;
  onLogout: () => void;
}) {
  const establishmentId = session.estabelecimentoId ?? 0;
  const [establishment, setEstablishment] = useState<Establishment | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [openOrders, setOpenOrders] = useState<OrderItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'geral' | 'produtos' | 'pedidos' | 'relatorios' | 'configuracao'>('geral');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [productForm, setProductForm] = useState<ProductFormState>({
    categoria: '',
    nome: '',
    descricao: '',
    precoDeCusto: '',
    precoDeVenda: '',
    quantidade: '',
    estoqueMinimo: '0',
    unidadeMedida: 0,
    imagem: null
  });
  const [setupForm, setSetupForm] = useState<EstablishmentSetupFormState>({
    nome: session.nome,
    email: session.email,
    googleId: '',
    telefone: '',
    endereco: '',
    horarioFuncionamento: '',
    imagem: null
  });

  async function loadWorkspace() {
    if (!establishmentId) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const [establishmentData, productList, clientList, openOrderList, historyList] = await Promise.all([
        getEstablishment(establishmentId),
        getProducts(establishmentId),
        getClients(establishmentId),
        getCart(establishmentId),
        getHistory(establishmentId)
      ]);

      setEstablishment(establishmentData);
      setProducts(productList);
      setClients(clientList);
      setOpenOrders(openOrderList);
      setHistory(historyList);
      setSetupForm({
        nome: establishmentData.nome,
        email: establishmentData.email,
        googleId: establishmentData.googleId,
        telefone: establishmentData.telefone ?? '',
        endereco: establishmentData.endereco ?? '',
        horarioFuncionamento: establishmentData.horarioFuncionamento ?? '',
        imagem: null
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao carregar painel.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadWorkspace();
  }, [establishmentId]);

  useEffect(() => {
    if (!establishmentId) {
      return;
    }

    const timer = window.setInterval(() => {
      void loadWorkspace();
    }, 10000);

    return () => window.clearInterval(timer);
  }, [establishmentId]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        item.nome?.toLowerCase().includes(term) ||
        item.descricao?.toLowerCase().includes(term) ||
        item.categoria?.toLowerCase().includes(term);
      const matchesCategory = categoryFilter === 'all' || item.categoria === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const lowStockProducts = useMemo(
    () => products.filter((item) => item.quantidade <= item.estoqueMinimo),
    [products]
  );

  const historyTotals = useMemo(() => {
    const revenue = history.reduce((accumulator, item) => accumulator + saleValue(item), 0);
    return {
      revenue,
      today: history.filter((item) => isToday(item.dataVenda)).reduce((accumulator, item) => accumulator + saleValue(item), 0),
      week: history.filter((item) => isThisWeek(item.dataVenda)).reduce((accumulator, item) => accumulator + saleValue(item), 0),
      month: history.filter((item) => isThisMonth(item.dataVenda)).reduce((accumulator, item) => accumulator + saleValue(item), 0),
      year: history.filter((item) => isThisYear(item.dataVenda)).reduce((accumulator, item) => accumulator + saleValue(item), 0),
      orders: history.length,
      averageTicket: history.length ? revenue / history.length : 0,
      dayTotals: sumByDay(history),
      monthTotals: sumByMonth(history),
      monthDays: sumByMonthDay(history)
    };
  }, [history]);

  async function handleSetupSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      const result = await configureEstablishment(establishmentId, setupForm);
      setEstablishment(result);
      const nextSession = { ...session, precisaConfiguracaoInicial: false };
      saveSession(nextSession);
      setMessage('Configuracao inicial salva com sucesso.');
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao salvar configuracao inicial.');
    }
  }

  async function handleProductSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      await saveProduct(establishmentId, productForm);
      setMessage('Produto salvo com sucesso.');
      setProductForm({
        categoria: '',
        nome: '',
        descricao: '',
        precoDeCusto: '',
        precoDeVenda: '',
        quantidade: '',
        estoqueMinimo: '0',
        unidadeMedida: 0,
        imagem: null
      });
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao salvar produto.');
    }
  }

  async function handleDeleteProduct(id: number) {
    try {
      await deleteProduct(establishmentId, id);
      setMessage('Produto removido.');
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao excluir produto.');
    }
  }

  async function handleUpdateOpenStatus(id: number, status: OrderStatus) {
    try {
      await updateActiveOrderStatus(establishmentId, id, status);
      setMessage('Status do pedido atualizado.');
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao atualizar status.');
    }
  }

  async function handleFinalizeClient(clientId: number) {
    try {
      await finalizePurchase(establishmentId, clientId);
      setMessage('Pedido finalizado e enviado para o historico.');
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao finalizar pedido.');
    }
  }

  async function handleHistoryStatus(id: number, status: OrderStatus) {
    try {
      await updateOrderStatus(establishmentId, id, status);
      setMessage('Status do historico atualizado.');
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao alterar status do historico.');
    }
  }

  async function handleClientDelete(id: number) {
    try {
      await deleteClient(establishmentId, id);
      setMessage('Cliente removido.');
      await loadWorkspace();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao remover cliente.');
    }
  }

  if (establishment && establishment.status !== 1) {
    return (
      <div className="workspace-shell">
        <aside className="sidebar">
          <p className="eyebrow">Estabelecimento</p>
          <h1>{establishment.nome}</h1>
          <button type="button" className="secondary" onClick={onLogout}>
            Sair
          </button>
        </aside>
        <main className="content">
          <section className="panel">
            <h2>
              {establishment.status === 0 ? 'Cadastro pendente' : 'Cadastro reprovado'}
            </h2>
            <p>
              {establishment.status === 0
                ? 'Seu acesso aguarda aprovação do DEV.'
                : 'Seu acesso foi reprovado. Solicite reavaliação ao administrador.'}
            </p>
          </section>
        </main>
      </div>
    );
  }

  if (session.precisaConfiguracaoInicial || (establishment && !establishment.configuracaoInicialConcluida)) {
    return (
      <div className="workspace-shell">
        <aside className="sidebar">
          <p className="eyebrow">Primeira configuração</p>
          <h1>{session.nome}</h1>
          <button type="button" className="secondary" onClick={onLogout}>
            Sair
          </button>
        </aside>

        <main className="content">
          <section className="panel">
            <div className="panel-head">
              <h2>Complete os dados iniciais do estabelecimento</h2>
              <p>Esses dados aparecem no painel e na área do cliente.</p>
            </div>

            <form className="form-grid" onSubmit={handleSetupSubmit}>
              <label>
                Nome
                <input value={setupForm.nome} onChange={(event) => setSetupForm({ ...setupForm, nome: event.target.value })} />
              </label>
              <label>
                E-mail
                <input value={setupForm.email} onChange={(event) => setSetupForm({ ...setupForm, email: event.target.value })} />
              </label>
              <label>
                Google Id
                <input value={setupForm.googleId} onChange={(event) => setSetupForm({ ...setupForm, googleId: event.target.value })} />
              </label>
              <label>
                Telefone
                <input value={setupForm.telefone} onChange={(event) => setSetupForm({ ...setupForm, telefone: event.target.value })} />
              </label>
              <label>
                Endereço
                <input value={setupForm.endereco} onChange={(event) => setSetupForm({ ...setupForm, endereco: event.target.value })} />
              </label>
              <label>
                Horário de funcionamento
                <input value={setupForm.horarioFuncionamento} onChange={(event) => setSetupForm({ ...setupForm, horarioFuncionamento: event.target.value })} />
              </label>
              <label className="span-2">
                Logo/Foto
                <input type="file" accept="image/*" onChange={(event) => setSetupForm({ ...setupForm, imagem: event.target.files?.[0] ?? null })} />
              </label>

              <button type="submit">Salvar configuração</button>
            </form>
          </section>
        </main>
      </div>
    );
  }

  const groupedOrders = Array.from(groupBy(openOrders, (item) => item.clienteId).entries());
  const categories = Array.from(new Set(products.map((item) => item.categoria).filter(Boolean))) as string[];

  return (
    <div className="workspace-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">Painel do estabelecimento</p>
          <h1>{establishment?.nome ?? session.nome}</h1>
          <p className="sidebar-copy">{session.email}</p>
        </div>

        <button type="button" className="secondary" onClick={onLogout}>
          Sair
        </button>

        <nav className="tabs">
          {[
            ['geral', 'Geral'],
            ['produtos', 'Produtos'],
            ['pedidos', 'Pedidos'],
            ['relatorios', 'Relatórios'],
            ['configuracao', 'Configuração']
          ].map(([key, label]) => (
            <button key={key} type="button" className={tab === key ? 'tab active' : 'tab'} onClick={() => setTab(key as typeof tab)}>
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Operação</p>
            <h2>Gestão de produtos, pedidos e vendas</h2>
          </div>
          <div className="topbar-status">{loading ? 'Carregando' : 'Atualizado'}</div>
        </header>

        {(message || error) && (
          <section className="alerts">
            {message && <div className="alert success">{message}</div>}
            {error && <div className="alert error">{error}</div>}
          </section>
        )}

        <section className="stats-grid">
          <article className="stat-card"><span>Produtos</span><strong>{products.length}</strong></article>
          <article className="stat-card"><span>Pedidos abertos</span><strong>{openOrders.length}</strong></article>
          <article className="stat-card"><span>Clientes</span><strong>{clients.length}</strong></article>
          <article className="stat-card"><span>Histórico</span><strong>{history.length}</strong></article>
        </section>

        {lowStockProducts.length > 0 && (
          <section className="panel warning-panel">
            <h3>Alertas de estoque</h3>
            <p>Produtos abaixo ou no estoque mínimo.</p>
            <div className="table-list compact">
              {lowStockProducts.map((item) => (
                <div key={item.id} className="list-row">
                  <strong>{item.nome}</strong>
                  <span>{item.quantidade} / {item.estoqueMinimo}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'geral' && (
          <section className="dashboard-grid">
            <article className="panel">
              <div className="panel-head">
                <h3>Resumo</h3>
                <p>Visão geral rápida do estabelecimento.</p>
              </div>
              <div className="summary-grid">
                <div className="summary-box"><span>Total vendido hoje</span><strong>{currency.format(historyTotals.today)}</strong></div>
                <div className="summary-box"><span>Total vendido na semana</span><strong>{currency.format(historyTotals.week)}</strong></div>
                <div className="summary-box"><span>Total vendido no mês</span><strong>{currency.format(historyTotals.month)}</strong></div>
                <div className="summary-box"><span>Total vendido no ano</span><strong>{currency.format(historyTotals.year)}</strong></div>
                <div className="summary-box"><span>Pedidos registrados</span><strong>{historyTotals.orders}</strong></div>
                <div className="summary-box"><span>Ticket médio</span><strong>{currency.format(historyTotals.averageTicket)}</strong></div>
              </div>
            </article>

            <article className="panel">
              <div className="panel-head">
                <h3>Acesso rápido</h3>
                <p>Aprovações e ajustes principais.</p>
              </div>
              <div className="table-list compact">
                <button type="button" className="secondary" onClick={() => setTab('produtos')}>Cadastrar produto</button>
                <button type="button" className="secondary" onClick={() => setTab('pedidos')}>Ver pedidos</button>
                <button type="button" className="secondary" onClick={() => setTab('relatorios')}>Abrir relatórios</button>
              </div>
            </article>
          </section>
        )}

        {tab === 'produtos' && (
          <section className="two-columns">
            <article className="panel">
              <div className="panel-head">
                <h3>Novo produto</h3>
                <p>Categoria, unidade, estoque e imagem.</p>
              </div>

              <form className="form-grid" onSubmit={handleProductSubmit}>
                <label>
                  Categoria
                  <input value={productForm.categoria} onChange={(event) => setProductForm({ ...productForm, categoria: event.target.value })} />
                </label>
                <label>
                  Nome
                  <input value={productForm.nome} onChange={(event) => setProductForm({ ...productForm, nome: event.target.value })} />
                </label>
                <label className="span-2">
                  Descrição
                  <textarea value={productForm.descricao} onChange={(event) => setProductForm({ ...productForm, descricao: event.target.value })} />
                </label>
                <label>
                  Custo
                  <input type="number" step="0.01" value={productForm.precoDeCusto} onChange={(event) => setProductForm({ ...productForm, precoDeCusto: event.target.value })} />
                </label>
                <label>
                  Venda
                  <input type="number" step="0.01" value={productForm.precoDeVenda} onChange={(event) => setProductForm({ ...productForm, precoDeVenda: event.target.value })} />
                </label>
                <label>
                  Quantidade
                  <input type="number" value={productForm.quantidade} onChange={(event) => setProductForm({ ...productForm, quantidade: event.target.value })} />
                </label>
                <label>
                  Estoque mínimo
                  <input type="number" value={productForm.estoqueMinimo} onChange={(event) => setProductForm({ ...productForm, estoqueMinimo: event.target.value })} />
                </label>
                <label>
                  Unidade
                  <select value={productForm.unidadeMedida} onChange={(event) => setProductForm({ ...productForm, unidadeMedida: Number(event.target.value) as ProductUnit })}>
                    {Object.entries(unitLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className="span-2">
                  Imagem
                  <input type="file" accept="image/*" onChange={(event) => setProductForm({ ...productForm, imagem: event.target.files?.[0] ?? null })} />
                </label>

                <button type="submit">Salvar produto</button>
              </form>
            </article>

            <article className="panel">
              <div className="panel-head">
                <h3>Produtos cadastrados</h3>
                <p>Busca, filtro e desativação.</p>
              </div>

              <div className="product-filters">
                <input placeholder="Buscar por nome, categoria ou descrição" value={search} onChange={(event) => setSearch(event.target.value)} />
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option value="all">Todas as categorias</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="table-list scrollable">
                {filteredProducts.map((item) => (
                  <div key={item.id} className="list-row stack">
                    <div>
                      <strong>{item.nome}</strong>
                      <p>{item.categoria || 'Sem categoria'} • {unitLabels[item.unidadeMedida]}</p>
                      <p>{item.descricao || 'Sem descrição'}</p>
                    </div>
                    <div className="row-actions">
                      <span>{currency.format(item.precoDeVenda)} • Estoque {item.quantidade}</span>
                      <button type="button" className="danger" onClick={() => void handleDeleteProduct(item.id)}>Excluir</button>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        )}

        {tab === 'pedidos' && (
          <section className="panel">
            <div className="panel-head">
              <h3>Pedidos abertos</h3>
              <p>Atualize status, finalize por cliente e acompanhe o que chegou.</p>
            </div>

            <div className="orders-grid">
              {groupedOrders.map(([clientId, items]) => {
                const client = clients.find((item) => item.id === clientId);
                return (
                  <article key={clientId} className="order-card">
                    <div className="history-head">
                      <strong>{client?.nome ?? `Cliente ${clientId}`}</strong>
                      <span>{client ? ['Delivery', 'Retirada', 'Mesa'][client.modoCliente] : 'Sem modo'}</span>
                    </div>
                    <div className="table-list compact">
                      {items.map((item) => (
                        <div key={item.id} className="list-row stack">
                          <div>
                            <strong>{item.nomeProduto}</strong>
                            <p>{item.quantidade} x {currency.format(item.valorUnitario)}</p>
                            <span className={`pill status-${item.statusPedido}`}>{orderStatusLabels[item.statusPedido]}</span>
                          </div>
                          <div className="row-actions">
                            <select value={item.statusPedido} onChange={(event) => void handleUpdateOpenStatus(item.id, Number(event.target.value) as OrderStatus)}>
                              {Object.entries(orderStatusLabels).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button type="button" onClick={() => void handleFinalizeClient(clientId)}>
                      Finalizar pedido do cliente
                    </button>
                  </article>
                );
              })}
            </div>

            <div className="panel-head">
              <h3>Clientes cadastrados</h3>
            </div>
            <div className="table-list scrollable">
              {clients.map((item) => (
                <div key={item.id} className="list-row stack">
                  <div>
                    <strong>{item.nome}</strong>
                    <p>{item.telefone || 'Sem telefone'} • {['Delivery', 'Retirada', 'Mesa'][item.modoCliente]}</p>
                  </div>
                  <div className="row-actions">
                    <button type="button" className="secondary" onClick={() => void handleFinalizeClient(item.id)}>Finalizar</button>
                    <button type="button" className="danger" onClick={() => void handleClientDelete(item.id)}>Excluir</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'relatorios' && (
          <section className="panel">
            <div className="panel-head">
              <h3>Relatórios e vendas</h3>
              <p>Resumo financeiro calculado pelo histórico salvo no backend.</p>
            </div>

            <section className="stats-grid">
              <article className="stat-card"><span>Hoje</span><strong>{currency.format(historyTotals.today)}</strong></article>
              <article className="stat-card"><span>Semana</span><strong>{currency.format(historyTotals.week)}</strong></article>
              <article className="stat-card"><span>Mês</span><strong>{currency.format(historyTotals.month)}</strong></article>
              <article className="stat-card"><span>Ano</span><strong>{currency.format(historyTotals.year)}</strong></article>
            </section>

            <section className="chart-grid">
              <BarChart title="Por dia da semana" labels={['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']} values={historyTotals.dayTotals} />
              <BarChart title="Por mês" labels={['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']} values={historyTotals.monthTotals} />
              <BarChart title="Por dia do mês" labels={Array.from({ length: 31 }, (_, index) => String(index + 1))} values={historyTotals.monthDays} />
            </section>

            <div className="panel-head">
              <h3>Histórico recente</h3>
            </div>
            <div className="table-list scrollable">
              {history.slice(0, 20).map((item) => (
                <div key={item.id} className="list-row stack">
                  <div>
                    <strong>{item.nomeProduto}</strong>
                    <p>Cliente {item.clienteId} • {formatDateTime(item.dataVenda)}</p>
                    <span className={`pill status-${item.statusPedido}`}>{orderStatusLabels[item.statusPedido]}</span>
                  </div>
                  <div className="row-actions">
                    <span>{currency.format(saleValue(item))}</span>
                    <select value={item.statusPedido} onChange={(event) => void handleHistoryStatus(item.id, Number(event.target.value) as OrderStatus)}>
                      {Object.entries(orderStatusLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'configuracao' && (
          <section className="panel">
            <div className="panel-head">
              <h3>Configuração do estabelecimento</h3>
              <p>Atualize dados institucionais e foto da loja.</p>
            </div>

            <form className="form-grid" onSubmit={handleSetupSubmit}>
              <label>
                Nome
                <input value={setupForm.nome} onChange={(event) => setSetupForm({ ...setupForm, nome: event.target.value })} />
              </label>
              <label>
                E-mail
                <input value={setupForm.email} onChange={(event) => setSetupForm({ ...setupForm, email: event.target.value })} />
              </label>
              <label>
                Google Id
                <input value={setupForm.googleId} onChange={(event) => setSetupForm({ ...setupForm, googleId: event.target.value })} />
              </label>
              <label>
                Telefone
                <input value={setupForm.telefone} onChange={(event) => setSetupForm({ ...setupForm, telefone: event.target.value })} />
              </label>
              <label>
                Endereço
                <input value={setupForm.endereco} onChange={(event) => setSetupForm({ ...setupForm, endereco: event.target.value })} />
              </label>
              <label>
                Horário de funcionamento
                <input value={setupForm.horarioFuncionamento} onChange={(event) => setSetupForm({ ...setupForm, horarioFuncionamento: event.target.value })} />
              </label>
              <label className="span-2">
                Imagem
                <input type="file" accept="image/*" onChange={(event) => setSetupForm({ ...setupForm, imagem: event.target.files?.[0] ?? null })} />
              </label>

              <button type="submit">Salvar configuração</button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

function BarChart({ title, labels, values }: { title: string; labels: string[]; values: number[] }) {
  const max = maxValue(values);

  return (
    <article className="panel chart-card">
      <div className="panel-head">
        <h3>{title}</h3>
      </div>
      <div className="bars">
        {labels.map((label, index) => (
          <div key={label} className="bar-row">
            <span>{label}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(values[index] / max) * 100}%` }} />
            </div>
            <strong>{currency.format(values[index] ?? 0)}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}

function CustomerStorefront() {
  const [establishmentIdInput, setEstablishmentIdInput] = useState('');
  const [establishment, setEstablishment] = useState<Establishment | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [cart, setCart] = useState<Array<{ productId: number; nome: string; quantidade: number; preco: number; unidade: ProductUnit }>>(() => {
    return [];
  });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [mode, setMode] = useState<ClientFormState['modoCliente']>(0);
  const [clientForm, setClientForm] = useState<ClientFormState>({
    nome: '',
    telefone: '',
    modoCliente: 0,
    endereco: '',
    numeroMesa: ''
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const storageKey = `${CUSTOMER_CART_PREFIX}${establishmentIdInput || 'draft'}`;

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        setCart(JSON.parse(saved));
      } catch {
        localStorage.removeItem(storageKey);
      }
    }
  }, [storageKey]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, storageKey]);

  async function loadProducts(id: number) {
    setLoading(true);
    setError('');
    try {
      const [establishmentData, productList, clientList] = await Promise.all([
        getEstablishment(id),
        getProducts(id),
        getClients(id).catch(() => [])
      ]);
      setEstablishment(establishmentData);
      setProducts(productList);
      setClients(clientList);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao carregar a loja.');
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        item.nome?.toLowerCase().includes(term) ||
        item.descricao?.toLowerCase().includes(term) ||
        item.categoria?.toLowerCase().includes(term);
      const matchesCategory = categoryFilter === 'all' || item.categoria === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const categories = Array.from(new Set(products.map((item) => item.categoria).filter(Boolean))) as string[];

  function addToCart(product: Product) {
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) {
        return current.map((item) =>
          item.productId === product.id ? { ...item, quantidade: item.quantidade + 1 } : item
        );
      }

      return [
        ...current,
        {
          productId: product.id,
          nome: product.nome ?? '',
          quantidade: 1,
          preco: product.precoDeVenda,
          unidade: product.unidadeMedida
        }
      ];
    });
  }

  function removeFromCart(productId: number) {
    setCart((current) => current.filter((item) => item.productId !== productId));
  }

  async function handleLoad(event: FormEvent) {
    event.preventDefault();
    const id = Number(establishmentIdInput);
    if (!id || id <= 0) {
      setError('Informe um estabelecimentoId valido.');
      return;
    }
    await loadProducts(id);
  }

  async function handlePlaceOrder(event: FormEvent) {
    event.preventDefault();
    const id = Number(establishmentIdInput);

    if (!id || cart.length === 0) {
      setError('Selecione a loja e adicione produtos ao carrinho.');
      return;
    }

    try {
      const client = await saveClient(id, clientForm);
      for (const item of cart) {
        await addPurchase(id, {
          clienteId: String(client.id),
          produtoId: String(item.productId),
          quantidade: String(item.quantidade)
        });
      }

      await finalizePurchase(id, client.id);
      setMessage('Pedido enviado com sucesso.');
      setCart([]);
      setClientForm({ nome: '', telefone: '', modoCliente: mode, endereco: '', numeroMesa: '' });
      localStorage.removeItem(storageKey);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao enviar pedido.');
    }
  }

  return (
    <div className="customer-shell">
      <header className="customer-hero">
        <div>
          <p className="eyebrow">Área do cliente</p>
          <h1>Faça seu pedido pelo celular</h1>
          <p>{establishment?.nome ?? 'Selecione o estabelecimento para começar.'}</p>
        </div>
        <div className="hero-actions compact">
          <button type="button" className={mode === 0 ? '' : 'secondary'} onClick={() => { setMode(0); setClientForm((current) => ({ ...current, modoCliente: 0 })); }}>Delivery</button>
          <button type="button" className={mode === 1 ? '' : 'secondary'} onClick={() => { setMode(1); setClientForm((current) => ({ ...current, modoCliente: 1 })); }}>Retirada</button>
          <button type="button" className={mode === 2 ? '' : 'secondary'} onClick={() => { setMode(2); setClientForm((current) => ({ ...current, modoCliente: 2 })); }}>Mesa</button>
        </div>
      </header>

      {(message || error) && (
        <section className="alerts">
          {message && <div className="alert success">{message}</div>}
          {error && <div className="alert error">{error}</div>}
        </section>
      )}

      <section className="panel customer-panel">
        <form className="customer-start-form" onSubmit={handleLoad}>
          <label>
            ID do estabelecimento
            <input value={establishmentIdInput} onChange={(event) => setEstablishmentIdInput(event.target.value)} />
          </label>
          <button type="submit">Carregar cardápio</button>
        </form>

        <div className="product-filters">
          <input placeholder="Buscar produto" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">Todas as categorias</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div className="customer-layout">
          <div className="customer-menu">
            {filteredProducts.map((product) => (
              <article key={product.id} className="menu-card">
                <div>
                  <span className="pill">{product.categoria || 'Sem categoria'}</span>
                  <h3>{product.nome}</h3>
                  <p>{product.descricao}</p>
                </div>
                <div className="menu-footer">
                  <strong>{currency.format(product.precoDeVenda)}</strong>
                  <button type="button" onClick={() => addToCart(product)}>Adicionar</button>
                </div>
              </article>
            ))}
          </div>

          <aside className="customer-cart">
            <h3>Carrinho</h3>
            {cart.map((item) => (
              <div key={item.productId} className="list-row stack">
                <div>
                  <strong>{item.nome}</strong>
                  <p>{item.quantidade} x {currency.format(item.preco)}</p>
                </div>
                <div className="row-actions">
                  <button type="button" className="secondary" onClick={() => removeFromCart(item.productId)}>
                    Remover
                  </button>
                </div>
              </div>
            ))}

            <form className="form-grid customer-form" onSubmit={handlePlaceOrder}>
              <label>
                Nome
                <input value={clientForm.nome} onChange={(event) => setClientForm({ ...clientForm, nome: event.target.value, modoCliente: mode })} />
              </label>
              <label>
                Telefone
                <input value={clientForm.telefone} onChange={(event) => setClientForm({ ...clientForm, telefone: event.target.value, modoCliente: mode })} />
              </label>

              {mode === 0 && (
                <label className="span-2">
                  Endereço
                  <input value={clientForm.endereco} onChange={(event) => setClientForm({ ...clientForm, endereco: event.target.value, modoCliente: mode })} />
                </label>
              )}

              {mode === 2 && (
                <label className="span-2">
                  Número da mesa
                  <input value={clientForm.numeroMesa} onChange={(event) => setClientForm({ ...clientForm, numeroMesa: event.target.value, modoCliente: mode })} />
                </label>
              )}

              <button type="submit" disabled={loading}>Enviar pedido</button>
            </form>
          </aside>
        </div>
      </section>
    </div>
  );
}

function App() {
  const [route, setRoute] = useState<RouteArea>(() => getRouteFromPath(window.location.pathname));
  const [session, setSession] = useState<GoogleLoginResponse | null>(() => loadSession());

  useEffect(() => {
    const handlePop = () => setRoute(getRouteFromPath(window.location.pathname));
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  function navigate(path: string) {
    window.history.pushState({}, '', path);
    setRoute(getRouteFromPath(path));
  }

  function handleLoginSuccess(response: GoogleLoginResponse) {
    setSession(response);
    saveSession(response);

    if (isDevAccess(response.tipoAcesso)) {
      navigate('/dev');
      return;
    }

    navigate('/estabelecimento');
  }

  function logout() {
    setSession(null);
    saveSession(null);
    navigate('/');
  }

  if (route === 'home') {
    return <HomePage onNavigate={navigate} />;
  }

  if (route === 'cliente') {
    return <CustomerStorefront />;
  }

  if (route === 'dev') {
    if (session && isDevAccess(session.tipoAcesso)) {
      return <DevDashboard session={session} onLogout={logout} />;
    }

    return <LoginPage area="dev" onLogin={handleLoginSuccess} onBack={() => navigate('/')} onCancel={logout} />;
  }

  if (route === 'estabelecimento') {
    if (session && isEstablishmentAccess(session.tipoAcesso)) {
      return <EstablishmentWorkspace session={session} onLogout={logout} />;
    }

    return <LoginPage area="estabelecimento" onLogin={handleLoginSuccess} onBack={() => navigate('/')} onCancel={logout} />;
  }

  return <HomePage onNavigate={navigate} />;
}

export default App;