import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { NotaFiscalManual, PedidoFiscalResumo, StatusNotaFiscalManual } from '../models';

export interface SalvarNotaFiscalManualPayload {
  estabelecimentoId: number;
  status: StatusNotaFiscalManual;
  numero?: string | null;
  serie?: string | null;
  chaveAcesso?: string | null;
  descricao?: string | null;
  clienteNome?: string | null;
  clienteDocumento?: string | null;
  clienteCpf?: string | null;
  clienteCnpj?: string | null;
  observacoesFiscais?: string | null;
  pdfDanfe?: File | null;
  xml?: File | null;
}

@Injectable({
  providedIn: 'root'
})
export class NotasFiscaisService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = 'http://localhost:5294/api/NotaFiscalManual';

  getPedidos(estabelecimentoId: number): Promise<PedidoFiscalResumo[]> {
    return firstValueFrom(
      this.http.get<PedidoFiscalResumo[]>(`${this.apiBase}/pedidos?estabelecimentoId=${estabelecimentoId}`)
    );
  }

  getPendentes(estabelecimentoId: number): Promise<NotaFiscalManual[]> {
    return firstValueFrom(
      this.http.get<NotaFiscalManual[]>(`${this.apiBase}/pendentes?estabelecimentoId=${estabelecimentoId}`)
    );
  }

  getHistorico(estabelecimentoId: number): Promise<NotaFiscalManual[]> {
    return firstValueFrom(
      this.http.get<NotaFiscalManual[]>(`${this.apiBase}/historico?estabelecimentoId=${estabelecimentoId}`)
    );
  }

  getHistoricoPorPedido(pedidoId: number, estabelecimentoId: number): Promise<NotaFiscalManual[]> {
    return firstValueFrom(
      this.http.get<NotaFiscalManual[]>(`${this.apiBase}/pedido/${pedidoId}/historico?estabelecimentoId=${estabelecimentoId}`)
    );
  }

  marcarPedido(pedidoId: number, estabelecimentoId: number, precisaEmitirNota = true): Promise<NotaFiscalManual> {
    return firstValueFrom(
      this.http.post<NotaFiscalManual>(`${this.apiBase}/pedido/${pedidoId}/marcar-necessaria`, {
        estabelecimentoId,
        precisaEmitirNota
      })
    );
  }

  criarNota(pedidoId: number, payload: SalvarNotaFiscalManualPayload): Promise<NotaFiscalManual> {
    return firstValueFrom(
      this.http.post<NotaFiscalManual>(`${this.apiBase}/pedido/${pedidoId}`, this.toFormData(payload))
    );
  }

  atualizarNota(notaId: number, payload: SalvarNotaFiscalManualPayload): Promise<NotaFiscalManual> {
    return firstValueFrom(
      this.http.put<NotaFiscalManual>(`${this.apiBase}/${notaId}`, this.toFormData(payload))
    );
  }

  urlPdf(notaId: number, estabelecimentoId: number): string {
    return `${this.apiBase}/${notaId}/pdf?estabelecimentoId=${estabelecimentoId}`;
  }

  urlXml(notaId: number, estabelecimentoId: number): string {
    return `${this.apiBase}/${notaId}/xml?estabelecimentoId=${estabelecimentoId}`;
  }

  urlArquivoNota(notaId: number, estabelecimentoId: number): string {
    return `${this.apiBase}/${notaId}/arquivo?estabelecimentoId=${estabelecimentoId}`;
  }

  private toFormData(payload: SalvarNotaFiscalManualPayload): FormData {
    const formData = new FormData();
    formData.append('EstabelecimentoId', String(payload.estabelecimentoId));
    formData.append('Status', payload.status);
    formData.append('Numero', payload.numero ?? '');
    formData.append('Serie', payload.serie ?? '');
    formData.append('ChaveAcesso', payload.chaveAcesso ?? '');
    formData.append('Descricao', payload.descricao ?? '');
    formData.append('ClienteNome', payload.clienteNome ?? '');
    formData.append('ClienteDocumento', payload.clienteDocumento ?? '');
    formData.append('ClienteCpf', payload.clienteCpf ?? '');
    formData.append('ClienteCnpj', payload.clienteCnpj ?? '');
    formData.append('ObservacoesFiscais', payload.observacoesFiscais ?? '');

    if (payload.pdfDanfe) {
      formData.append('PdfDanfe', payload.pdfDanfe);
    }

    if (payload.xml) {
      formData.append('Xml', payload.xml);
    }

    return formData;
  }
}
