import type {
  AdminEstablishmentUpdateFormState,
  Establishment,
  EstablishmentSetupFormState,
  EstablishmentStatus,
  Client,
  ClientFormState,
  GoogleLoginResponse,
  HistoryItem,
  OrderItem,
  OrderStatus,
  Product,
  ProductFormState,
  PurchaseFormState
} from './types';

const API_BASE = '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!response.ok) {
    const contentType = response.headers.get('content-type') ?? '';
    const errorBody = contentType.includes('application/json') ? await response.json().catch(() => null) : await response.text().catch(() => '');
    const message = typeof errorBody === 'string' ? errorBody : errorBody?.message ?? errorBody?.mensagem ?? response.statusText;
    throw new Error(message || 'Falha na requisicao');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function buildQuery(params: Record<string, string | number | undefined | null>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, String(value));
    }
  });
  return query.toString();
}

export async function getProducts(estabelecimentoId: number) {
  return requestJson<Product[]>(`/api/produto?${buildQuery({ estabelecimentoId })}`);
}

export async function saveProduct(estabelecimentoId: number, form: ProductFormState) {
  const payload = new FormData();
  payload.append('EstabelecimentoId', String(estabelecimentoId));
  payload.append('Categoria', form.categoria);
  payload.append('Nome', form.nome);
  payload.append('Descricao', form.descricao);
  payload.append('PrecoDeCusto', form.precoDeCusto);
  payload.append('PrecoDeVenda', form.precoDeVenda);
  payload.append('Quantidade', form.quantidade);
  payload.append('EstoqueMinimo', form.estoqueMinimo);
  payload.append('UnidadeMedida', String(form.unidadeMedida));
  if (form.imagem) {
    payload.append('Imagem', form.imagem);
  }

  if (form.id) {
    return requestJson<Product>(`/api/produto/${form.id}`, {
      method: 'PUT',
      body: payload
    });
  }

  return requestJson<Product>('/api/produto', {
    method: 'POST',
    body: payload
  });
}

export async function deleteProduct(estabelecimentoId: number, id: number) {
  return requestJson<void>(`/api/produto/${id}?${buildQuery({ estabelecimentoId })}`, {
    method: 'DELETE'
  });
}

export async function getClients(estabelecimentoId: number) {
  return requestJson<Client[]>(`/api/cliente?${buildQuery({ estabelecimentoId })}`);
}

export async function saveClient(estabelecimentoId: number, form: ClientFormState) {
  const payload = {
    id: form.id ?? 0,
    estabelecimentoId,
    nome: form.nome,
    telefone: form.telefone,
    modoCliente: form.modoCliente,
    endereco: form.endereco || null,
    numeroMesa: form.numeroMesa ? Number(form.numeroMesa) : null
  };

  if (form.id) {
    const updatePayload = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        updatePayload.append(key, String(value));
      }
    });

    return requestJson<Client>(`/api/cliente/${form.id}`, {
      method: 'PUT',
      body: updatePayload
    });
  }

  return requestJson<Client>('/api/cliente', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function deleteClient(estabelecimentoId: number, id: number) {
  const form = new FormData();
  form.append('estabelecimentoId', String(estabelecimentoId));

  return requestJson<void>(`/api/cliente/${id}`, {
    method: 'DELETE',
    body: form
  });
}

export async function getCart(estabelecimentoId: number) {
  return requestJson<OrderItem[]>(`/api/compra?${buildQuery({ estabelecimentoId })}`);
}

export async function addPurchase(estabelecimentoId: number, form: PurchaseFormState) {
  return requestJson('/api/compra/realizar', {
    method: 'POST',
    body: JSON.stringify({
      estabelecimentoId,
      clienteId: Number(form.clienteId),
      produtoId: Number(form.produtoId),
      quantidade: Number(form.quantidade)
    })
  });
}

export async function updateActiveOrderStatus(estabelecimentoId: number, id: number, statusPedido: number) {
  return requestJson(`/api/compra/${id}/status-pedido`, {
    method: 'PUT',
    body: JSON.stringify({ estabelecimentoId, statusPedido })
  });
}

export async function finalizePurchase(estabelecimentoId: number, clienteId: number) {
  return requestJson('/api/compra/finalizar', {
    method: 'POST',
    body: JSON.stringify({ estabelecimentoId, clienteId })
  });
}

export async function deleteCartItem(estabelecimentoId: number, id: number) {
  return requestJson(`/api/compra/${id}?${buildQuery({ estabelecimentoId })}`, {
    method: 'DELETE'
  });
}

export async function getHistory(estabelecimentoId: number) {
  return requestJson<HistoryItem[]>(`/api/compra/historico?${buildQuery({ estabelecimentoId })}`);
}

export async function updateOrderStatus(estabelecimentoId: number, id: number, statusPedido: OrderStatus) {
  return requestJson(`/api/compra/historico/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ estabelecimentoId, statusPedido })
  });
}

export async function loginWithGoogle(token: string) {
  return requestJson<GoogleLoginResponse>('/api/auth/google', {
    method: 'POST',
    body: JSON.stringify({ token })
  });
}

export async function loginDevManual(email: string, senha: string) {
  return requestJson<GoogleLoginResponse>('/api/auth/dev-login', {
    method: 'POST',
    body: JSON.stringify({ email, senha })
  });
}

export async function getEstablishments(adminEmail: string, status?: EstablishmentStatus) {
  return requestJson<Establishment[]>(`/api/admin/estabelecimentos?${buildQuery({ adminEmail, status })}`);
}

export async function updateEstablishmentStatus(id: number, adminEmail: string, status: EstablishmentStatus) {
  const form = new FormData();
  form.append('AdminEmail', adminEmail);
  form.append('Status', String(status));

  return requestJson<Establishment>(`/api/admin/estabelecimentos/${id}/status`, {
    method: 'PUT',
    body: form
  });
}

export async function resetEstablishmentAccess(id: number, adminEmail: string) {
  return requestJson(`/api/admin/estabelecimentos/${id}/reset`, {
    method: 'POST',
    body: JSON.stringify({ adminEmail })
  });
}

export async function updateEstablishmentData(id: number, adminEmail: string, form: AdminEstablishmentUpdateFormState) {
  const payload = new FormData();
  payload.append('AdminEmail', adminEmail);
  payload.append('EstabelecimentoId', String(id));
  payload.append('Nome', form.nome);
  payload.append('Email', form.email);
  payload.append('GoogleId', form.googleId);
  payload.append('Telefone', form.telefone);
  payload.append('Endereco', form.endereco);
  payload.append('HorarioFuncionamento', form.horarioFuncionamento);

  if (form.imagem) {
    payload.append('Imagem', form.imagem);
  }

  return requestJson<Establishment>(`/api/admin/estabelecimentos/${id}`, {
    method: 'PUT',
    body: payload
  });
}

export async function getEstablishment(id: number) {
  return requestJson<Establishment>(`/api/estabelecimento/${id}`);
}

export async function configureEstablishment(id: number, form: EstablishmentSetupFormState) {
  const payload = new FormData();
  payload.append('EstabelecimentoId', String(id));
  payload.append('Nome', form.nome);
  payload.append('Email', form.email);
  payload.append('GoogleId', form.googleId);
  payload.append('Telefone', form.telefone);
  payload.append('Endereco', form.endereco);
  payload.append('HorarioFuncionamento', form.horarioFuncionamento);

  if (form.imagem) {
    payload.append('Imagem', form.imagem);
  }

  return requestJson<Establishment>(`/api/estabelecimento/${id}/configuracao`, {
    method: 'PUT',
    body: payload
  });
}