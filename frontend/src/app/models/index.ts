export type TipoAcesso = 'Dev' | 'Admin' | 'Estabelecimento';
export type StatusEstabelecimento = 'Pendente' | 'Aprovado' | 'Reprovado';
export type StatusPedido = 'Aguardando' | 'Pendente' | 'Preparo' | 'Pronto' | 'Saiu' | 'Finalizado' | 'Cancelado' | 'Recusado';
export type StatusPagamento = 'Pendente' | 'Pago' | 'Falhou' | 'Reembolsado';
export type TipoPagamento = 'PIX' | 'Dinheiro' | 'Débito' | 'Crédito' | 'MercadoPago' | 'PagBank' | 'Stripe';
export type TipoEntrega = 'Retirada' | 'Delivery' | 'Balcão';
export type StatusLoja = 'Aberto' | 'Fechado' | 'Pausado' | 'EncerradoManualmente';
export type TipoNegocio = 'Quiosque' | 'Lanchonete' | 'Açaíteria' | 'Hamburgueria' | 'Restaurante' | 'Sorveteria' | 'Outro';
export type StatusProduto = 'Ativo' | 'Desativado';

export interface CadastroEstabelecimentoDto {
  nomeResponsavel: string;
  email: string;
  senha: string;
  telefone: string;
  nomeEstabelecimento: string;
  documento: string;
  tipoNegocio: TipoNegocio;
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  logoUrl: string;
  bannerUrl: string;
  logoFile?: File | null;
  bannerFile?: File | null;
  corPrincipal: string;
  status: 'Pendente';
}

export interface LoginResponse {
  mensagem: string;
  tipoAcesso: TipoAcesso;
  tipoAcessoPermitido: TipoAcesso;
  estabelecimentoId: number | null;
  slug?: string | null;
  email: string;
  nome: string;
  imagemUrl?: string | null;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  statusEstabelecimento?: StatusEstabelecimento | null;
  temDelivery: boolean;
  temDashboard: boolean;
  temCliente: boolean;
  temPagamentoAutomatico: boolean;
  podeAcessarPainel: boolean;
  precisaConfiguracaoInicial: boolean;
}

export interface Estabelecimento {
  id: number;
  estabelecimentoId: number;
  slug: string;
  nome: string;
  email: string;
  googleId: string;
  corTema: string;
  taxaEntrega: number;
  telefone?: string;
  endereco?: string;
  instagram?: string;
  whatsapp?: string;
  raioEntrega?: number;
  tempoMedioPreparo?: number;
  logo?: string;
  banner?: string;
  tipoAcessoPermitido: TipoAcesso;
  temDelivery: boolean;
  temDashboard: boolean;
  temCliente: boolean;
  temPagamentoAutomatico: boolean;
  status: StatusEstabelecimento;
  statusLoja: StatusLoja;
  configuracaoInicialConcluida: boolean;
}

export interface HorarioFuncionamento {
  diaSemana: 'Segunda' | 'Terça' | 'Quarta' | 'Quinta' | 'Sexta' | 'Sábado' | 'Domingo';
  aberto: boolean;
  horarioAbertura: string; // HH:mm
  horarioFechamento: string; // HH:mm
  temIntervalo: boolean;
  intervaloFechaAs?: string; // HH:mm
  intervaloReabreAs?: string; // HH:mm
}

export interface ConfiguracaoLoja {
  estabelecimentoId: number;
  logo: string;
  banner: string;
  nome: string;
  whatsapp: string;
  instagram: string;
  documento: string;
  endereco: string;
  taxaEntrega: number;
  raioEntrega: number;
  tempoMedioPreparo: number;
  aceitarPedidosAgendados: boolean;
  aceitarPedidosAte: number; // minutos antes do fechamento
  abrirAutomaticamente: boolean;
  fecharAutomaticamente: boolean;
  horarios: HorarioFuncionamento[];
}

export interface Pedido {
  id: number;
  estabelecimentoId: number;
  numero: string;
  clienteNome: string;
  clienteTelefone: string;
  clienteEmail: string;
  itens: ItemPedido[];
  tipoEntrega: TipoEntrega;
  enderecoEntrega?: string;
  observacoes: string;
  total: number;
  taxaEntrega: number;
  desconto: number;
  status: StatusPedido;
  tipoPagamento: TipoPagamento;
  statusPagamento: StatusPagamento;
  estimadoEmMinutos: number;
  motivoRecusa?: string;
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface ItemPedido {
  id: number;
  produtoId: number;
  produtoNome: string;
  tamanhoId?: number;
  tamanhoNome?: string;
  quantidade: number;
  preco: number;
  observacoes: string;
}

export interface Produto {
  id: number;
  estabelecimentoId: number;
  categoriaId: number;
  categoriaNome: string;
  nome: string;
  descricao: string;
  preco: number;
  precoDeCusto?: number;
  quantidade?: number;
  estoqueMinimo?: number;
  unidadeMedida?: number;
  status: StatusProduto;
  ativo: boolean;
  imagem?: string;
  tamanhos?: TamanhoProduto[];
  criadoEm: Date;
  atualizadoEm: Date;
}

export interface TamanhoProduto {
  id: number;
  nome: string;
  consumoQuantidade: number;
  unidadeMedida: number;
  precoAdional: number;
}

export interface Categoria {
  id: number;
  estabelecimentoId: number;
  nome: string;
  icone?: string;
  imagemUrl?: string | null;
  ordem: number;
  ativa: boolean;
  criadoEm: Date;
}

export interface Cliente {
  id: number;
  estabelecimentoId: number;
  nome: string;
  email: string;
  telefone: string;
  endereco?: string;
  observacao?: string;
  cidade?: string;
  cep?: string;
  cpf?: string;
  rg?: string;
  dataPrimeiraPedido: Date;
  totalGasto: number;
  pedidosRealizados: number;
  ativo: boolean;
  criadoEm: Date;
}

export interface DashboardMetricas {
  vendasDia: number;
  pedidosHoje: number;
  pedidosPendentes: number;
  pedidosAguardandoAprovacao: number;
  ticketMedio: number;
  produtosVendidos: number;
  clientesNovos: number;
  faturamentoMensal: number;
  lucroEstimado: number;
}

export interface VendasPorPeriodo {
  data: string;
  valor: number;
  quantidade: number;
}

export interface ProdutoMaisVendido {
  produtoId: number;
  nome: string;
  quantidade: number;
  valor: number;
}

export interface Financeiro {
  data: Date;
  tipo: 'Entrada' | 'Saída';
  descricao: string;
  valor: number;
  categoria: string;
  statusPagamento: StatusPagamento;
}

export interface EstabelecimentoAdmin {
  id: number;
  estabelecimentoId: number;
  nome: string;
  email: string;
  telefone?: string;
  endereco?: string;
  cidade?: string;
  dataCadastro: Date;
  plano: string;
  status: string;
  responsavelNome: string;
  responsavelEmail: string;
}

export interface AdminDashboard {
  totalEstabelecimentos: number;
  ativos: number;
  pendentes: number;
  bloqueados: number;
  suspensos: number;
  inativos: number;
  receitaMensal: number;
  totalPedidos: number;
}

export interface NotaFiscal {
  id: number;
  pedidoId: number;
  numero: string;
  serie: string;
  chaveAcesso: string;
  total: number;
  dataEmissao: Date;
  dataCancelamento?: Date;
  status: 'Emitida' | 'Cancelada';
}

export type StatusNotaFiscalManual = 'NaoSolicitada' | 'Pendente' | 'EmitidaManualmente' | 'Cancelada';

export interface PedidoFiscalResumo {
  id: number;
  clienteId: number;
  dataVenda: string;
  nomeProduto?: string | null;
  numeroPedido?: string | null;
  clienteNome?: string | null;
  clienteTelefone?: string | null;
  tipoEntrega?: string | null;
  quantidade: number;
  valorUnitario: number;
  taxaEntrega: number;
  total: number;
  statusPedido: string;
  ultimaNota?: NotaFiscalManual | null;
}

export interface NotaFiscalManual {
  id: number;
  estabelecimentoId: number;
  pedidoId: number;
  precisaEmitirNota: boolean;
  status: StatusNotaFiscalManual;
  numero?: string | null;
  serie?: string | null;
  chaveAcesso?: string | null;
  temPdfDanfe: boolean;
  temXml: boolean;
  temArquivoNota: boolean;
  descricao?: string | null;
  clienteNome?: string | null;
  clienteDocumento?: string | null;
  clienteCpf?: string | null;
  clienteCnpj?: string | null;
  observacoesFiscais?: string | null;
  criadoEm: string;
  atualizadoEm: string;
  emitidaEm?: string | null;
  canceladaEm?: string | null;
  pedido?: PedidoFiscalResumo | null;
}

export interface Pagamento {
  id: number;
  pedidoId: number;
  valor: number;
  tipo: TipoPagamento;
  status: StatusPagamento;
  transacaoId?: string;
  processadorPagamento?: string;
  criadoEm: Date;
}
