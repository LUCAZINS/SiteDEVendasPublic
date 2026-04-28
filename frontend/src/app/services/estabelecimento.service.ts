import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { LoginResponse, Estabelecimento, ConfiguracaoLoja, StatusLoja, CadastroEstabelecimentoDto } from '../models';
import { UiService } from './ui.service';

@Injectable({
  providedIn: 'root'
})
export class EstabelecimentoService {
  private readonly http = inject(HttpClient);
  private readonly ui = inject(UiService);

  private readonly apiBase = 'http://localhost:5294/api';
  private sessao$ = new BehaviorSubject<LoginResponse | null>(null);
  private estabelecimento$ = new BehaviorSubject<Estabelecimento | null>(null);
  private config$ = new BehaviorSubject<ConfiguracaoLoja | null>(null);
  private statusLoja$ = new BehaviorSubject<StatusLoja>('Fechado');

  getSessao$(): Observable<LoginResponse | null> {
    return this.sessao$.asObservable();
  }

  getEstabelecimento$(): Observable<Estabelecimento | null> {
    return this.estabelecimento$.asObservable();
  }

  getConfiguracao$(): Observable<ConfiguracaoLoja | null> {
    return this.config$.asObservable();
  }

  atualizarSessao(atualizacoes: Partial<Pick<LoginResponse, 'nome' | 'email'>>): void {
    const sessaoAtual = this.sessao$.value;
    if (!sessaoAtual) return;

    const sessaoAtualizada: LoginResponse = {
      ...sessaoAtual,
      ...atualizacoes
    };

    this.sessao$.next(sessaoAtualizada);
    localStorage.setItem('quiosque-estabelecimento-session', JSON.stringify(sessaoAtualizada));
  }

  getStatusLoja$(): Observable<StatusLoja> {
    return this.statusLoja$.asObservable();
  }

  async fazerLogin(email: string, senha: string): Promise<void> {
    try {
      const resposta = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.apiBase}/Auth/login`, {
          email,
          senha
        })
      );

      this.sessao$.next(resposta);
      localStorage.setItem('quiosque-estabelecimento-session', JSON.stringify(resposta));
      
      if (resposta.estabelecimentoId) {
        await this.carregarEstabelecimento(resposta.estabelecimentoId);
        await this.carregarConfiguracao(resposta.estabelecimentoId);
      }

      this.ui.mostrarToast('Login realizado com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast(
        error?.error?.mensagem || 'Erro ao fazer login',
        'erro'
      );
      throw error;
    }
  }

  async fazerLoginGoogle(token: string): Promise<void> {
    try {
      const resposta = await firstValueFrom(
        this.http.post<LoginResponse>(`${this.apiBase}/Auth/google`, {
          token
        })
      );

      this.sessao$.next(resposta);
      localStorage.setItem('quiosque-estabelecimento-session', JSON.stringify(resposta));

      if (resposta.estabelecimentoId) {
        await this.carregarEstabelecimento(resposta.estabelecimentoId);
        await this.carregarConfiguracao(resposta.estabelecimentoId);
      }

      this.ui.mostrarToast('Login realizado com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast(
        error?.error?.mensagem || 'Erro ao fazer login com Google',
        'erro'
      );
      throw error;
    }
  }

  async cadastrarEstabelecimento(payload: CadastroEstabelecimentoDto): Promise<void> {
    try {
      const formData = new FormData();
      formData.append('EstabelecimentoId', '0');
      formData.append('Nome', payload.nomeEstabelecimento);
      formData.append('Email', payload.email);
      formData.append('Senha', payload.senha);
      formData.append('Telefone', payload.telefone);
      formData.append('Endereco', payload.endereco);
      formData.append('CorTema', payload.corPrincipal);
      formData.append('Slug', payload.nomeEstabelecimento);

      await firstValueFrom(
        this.http.post(`${this.apiBase}/Auth/estabelecimento`, formData)
      );

      this.ui.mostrarToast(
        'Cadastro enviado com sucesso. Aguarde aprovação do administrador.',
        'sucesso'
      );
    } catch (error: any) {
      this.ui.mostrarToast(
        error?.error?.mensagem || 'Erro ao enviar cadastro',
        'erro'
      );
      throw error;
    }
  }

  async carregarEstabelecimento(id: number): Promise<void> {
    try {
      // TODO: criar endpoint GET /api/Estabelecimento/{id}
      // Por enquanto, usar dados da sessão
      const sessao = this.sessao$.value;
      if (sessao) {
        const estabelecimento: Estabelecimento = {
          id,
          estabelecimentoId: id,
          nome: 'Lanchonete XYZ',
          email: sessao.email,
          slug: 'lanchonete-xyz',
          googleId: '',
          corTema: '#FF6B6B',
          taxaEntrega: 5.00,
          telefone: '(11) 98765-4321',
          endereco: 'Rua das Flores, 123 - SP',
          instagram: '@lanchonete.xyz',
          whatsapp: '5511987654321',
          raioEntrega: 5,
          tempoMedioPreparo: 30,
          logo: '',
          banner: '',
          tipoAcessoPermitido: 'Estabelecimento',
          temDelivery: true,
          temDashboard: true,
          temCliente: true,
          temPagamentoAutomatico: true,
          status: 'Aprovado',
          configuracaoInicialConcluida: true
        };
        this.estabelecimento$.next(estabelecimento);
      }
    } catch (error: any) {
      console.error('Erro ao carregar estabelecimento:', error);
    }
  }

  async carregarConfiguracao(estabelecimentoId: number): Promise<void> {
    try {
      // TODO: criar endpoint GET /api/Estabelecimento/{id}/configuracao
      // Por enquanto usar mock
      const config: ConfiguracaoLoja = {
        estabelecimentoId,
        logo: '',
        banner: '',
        nome: 'Lanchonete XYZ',
        whatsapp: '5511987654321',
        instagram: '@lanchonete.xyz',
        endereco: 'Rua das Flores, 123 - SP',
        taxaEntrega: 5.00,
        raioEntrega: 5,
        tempoMedioPreparo: 30,
        aceitarPedidosAgendados: true,
        aceitarPedidosAte: 30,
        abrirAutomaticamente: true,
        fecharAutomaticamente: true,
        horarios: [
          {
            diaSemana: 'Segunda',
            aberto: true,
            horarioAbertura: '08:00',
            horarioFechamento: '22:00',
            temIntervalo: false
          },
          {
            diaSemana: 'Terça',
            aberto: true,
            horarioAbertura: '08:00',
            horarioFechamento: '22:00',
            temIntervalo: false
          },
          {
            diaSemana: 'Quarta',
            aberto: true,
            horarioAbertura: '08:00',
            horarioFechamento: '22:00',
            temIntervalo: false
          },
          {
            diaSemana: 'Quinta',
            aberto: true,
            horarioAbertura: '08:00',
            horarioFechamento: '22:00',
            temIntervalo: false
          },
          {
            diaSemana: 'Sexta',
            aberto: true,
            horarioAbertura: '08:00',
            horarioFechamento: '23:00',
            temIntervalo: false
          },
          {
            diaSemana: 'Sábado',
            aberto: true,
            horarioAbertura: '10:00',
            horarioFechamento: '23:00',
            temIntervalo: false
          },
          {
            diaSemana: 'Domingo',
            aberto: true,
            horarioAbertura: '10:00',
            horarioFechamento: '22:00',
            temIntervalo: false
          }
        ]
      };
      this.config$.next(config);
    } catch (error: any) {
      console.error('Erro ao carregar configuração:', error);
    }
  }

  async salvarConfiguracao(config: ConfiguracaoLoja): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Estabelecimento/{id}/configuracao
      this.config$.next(config);
      localStorage.setItem('quiosque-config', JSON.stringify(config));
      this.ui.mostrarToast('Configurações salvas com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao salvar configurações', 'erro');
      throw error;
    }
  }

  async abrirExpediente(): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Estabelecimento/{id}/abrir-expediente
      this.statusLoja$.next('Aberto');
      localStorage.setItem('quiosque-loja-status', 'Aberto');
      this.ui.mostrarToast('Loja aberta com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao abrir expediente', 'erro');
      throw error;
    }
  }

  async encerrarExpediente(): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Estabelecimento/{id}/encerrar-expediente
      this.statusLoja$.next('EncerradoManualmente');
      localStorage.setItem('quiosque-loja-status', 'EncerradoManualmente');
      this.ui.mostrarToast('Expediente encerrado!', 'aviso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao encerrar expediente', 'erro');
      throw error;
    }
  }

  async pausarTemporariamente(): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Estabelecimento/{id}/pausar
      this.statusLoja$.next('Pausado');
      localStorage.setItem('quiosque-loja-status', 'Pausado');
      this.ui.mostrarToast('Loja pausada temporariamente', 'aviso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao pausar loja', 'erro');
      throw error;
    }
  }

  async reabrirLoja(): Promise<void> {
    try {
      // TODO: criar endpoint POST /api/Estabelecimento/{id}/reabrir
      this.statusLoja$.next('Aberto');
      localStorage.setItem('quiosque-loja-status', 'Aberto');
      this.ui.mostrarToast('Loja reaberта com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao reabrir loja', 'erro');
      throw error;
    }
  }

  sair(): void {
    this.sessao$.next(null);
    this.estabelecimento$.next(null);
    this.config$.next(null);
    this.statusLoja$.next('Fechado');
    localStorage.removeItem('quiosque-estabelecimento-session');
    localStorage.removeItem('quiosque-config');
    localStorage.removeItem('quiosque-loja-status');
  }

  restaurarSessao(): void {
    const sessaoSalva = localStorage.getItem('quiosque-estabelecimento-session');
    const statusSalvo = localStorage.getItem('quiosque-loja-status') as StatusLoja | null;
    
    if (sessaoSalva) {
      const sessao = JSON.parse(sessaoSalva) as LoginResponse;
      this.sessao$.next(sessao);
      
      if (statusSalvo) {
        this.statusLoja$.next(statusSalvo);
      }
    }
  }
}
