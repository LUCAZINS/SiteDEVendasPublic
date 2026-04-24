export type ProductStatus = 0 | 1;
export type ClientMode = 0 | 1 | 2;
export type OrderStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type EstablishmentStatus = 0 | 1 | 2;
export type AccessType = 0 | 1 | 'Dev' | 'Estabelecimento';
export type ProductUnit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Product {
  id: number;
  estabelecimentoId: number;
  categoria?: string | null;
  nome?: string;
  descricao?: string;
  precoDeCusto: number;
  precoDeVenda: number;
  quantidade: number;
  estoqueMinimo: number;
  unidadeMedida: ProductUnit;
  status: ProductStatus;
  imagemUrl?: string | null;
}

export interface Client {
  id: number;
  estabelecimentoId: number;
  nome?: string;
  telefone?: string;
  modoCliente: ClientMode;
  endereco?: string;
  numeroMesa?: number | null;
  carrinho?: OrderItem[];
}

export interface OrderItem {
  id: number;
  estabelecimentoId: number;
  clienteId: number;
  nomeCliente?: string;
  produtoId: number;
  nomeProduto?: string;
  quantidade: number;
  valorUnitario: number;
  subtotal: number;
  status: ProductStatus;
  statusPedido: OrderStatus;
}

export interface HistoryItem {
  id: number;
  estabelecimentoId: number;
  clienteId: number;
  dataVenda: string;
  statusPedido: OrderStatus;
  modoAtendimento?: string;
  numeroMesa?: number | null;
  produtoId: number;
  nomeProduto?: string;
  descricaoProduto?: string;
  quantidade: number;
  valorUnitario: number;
  valorCusto: number;
  status: ProductStatus;
}

export interface ProductFormState {
  id?: number;
  categoria: string;
  nome: string;
  descricao: string;
  precoDeCusto: string;
  precoDeVenda: string;
  quantidade: string;
  estoqueMinimo: string;
  unidadeMedida: ProductUnit;
  imagem: File | null;
}

export interface ClientFormState {
  id?: number;
  nome: string;
  telefone: string;
  modoCliente: ClientMode;
  endereco: string;
  numeroMesa: string;
}

export interface PurchaseFormState {
  clienteId: string;
  produtoId: string;
  quantidade: string;
}

export interface Establishment {
  id: number;
  estabelecimentoId: number;
  nome: string;
  email: string;
  googleId: string;
  imagemUrl?: string | null;
  telefone?: string | null;
  endereco?: string | null;
  horarioFuncionamento?: string | null;
  status: EstablishmentStatus;
  configuracaoInicialConcluida: boolean;
}

export interface GoogleLoginResponse {
  mensagem: string;
  tipoAcesso: AccessType;
  estabelecimentoId?: number | null;
  id?: number;
  nome: string;
  email: string;
  imagemUrl?: string | null;
  statusEstabelecimento?: EstablishmentStatus | null;
  podeAcessarPainel: boolean;
  precisaConfiguracaoInicial: boolean;
}

export interface AdminEstablishmentUpdateFormState {
  nome: string;
  email: string;
  googleId: string;
  telefone: string;
  endereco: string;
  horarioFuncionamento: string;
  imagem: File | null;
}

export interface EstablishmentSetupFormState {
  nome: string;
  email: string;
  googleId: string;
  telefone: string;
  endereco: string;
  horarioFuncionamento: string;
  imagem: File | null;
}