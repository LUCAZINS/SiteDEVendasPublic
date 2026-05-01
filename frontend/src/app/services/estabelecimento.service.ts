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
  private manualStatusOverride: StatusLoja | null = null;
  private statusPersistido: StatusLoja | null = null;
  private atualizandoStatus = false;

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
      formData.append('Documento', payload.documento);
      formData.append('Telefone', payload.telefone);
      formData.append('Endereco', payload.endereco);
      formData.append('CorTema', payload.corPrincipal);
      formData.append('Slug', payload.nomeEstabelecimento);
      if (payload.logoFile) {
        formData.append('Logo', payload.logoFile);
      }
      if (payload.bannerFile) {
        formData.append('Banner', payload.bannerFile);
      }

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
      const estabelecimento = await firstValueFrom(
        this.http.get<Estabelecimento>(`${this.apiBase}/Estabelecimento/${id}`)
      );

      this.estabelecimento$.next(estabelecimento);
      if (estabelecimento.statusLoja) {
        this.statusPersistido = estabelecimento.statusLoja;
        this.manualStatusOverride = this.ehStatusManual(estabelecimento.statusLoja) ? estabelecimento.statusLoja : null;
        this.statusLoja$.next(estabelecimento.statusLoja);
      }
    } catch (error: any) {
      console.error('Erro ao carregar estabelecimento:', error);
    }
  }

  async carregarConfiguracao(estabelecimentoId: number): Promise<void> {
    try {
      const config = await firstValueFrom(
        this.http.get<ConfiguracaoLoja>(`${this.apiBase}/Estabelecimento/${estabelecimentoId}/configuracao`)
      );

      this.config$.next(this.normalizarConfiguracao(config));
      if (this.statusPersistido !== null) {
        this.sincronizarStatusComHorarioAtual();
      }
    } catch (error: any) {
      console.error('Erro ao carregar configuração:', error);
      const config: ConfiguracaoLoja = this.criarConfiguracaoPadrao(estabelecimentoId);
      this.config$.next(this.normalizarConfiguracao(config));
      if (this.statusPersistido !== null) {
        this.sincronizarStatusComHorarioAtual();
      }
    }
  }

  async salvarConfiguracao(config: ConfiguracaoLoja): Promise<void> {
    try {
      await firstValueFrom(
        this.http.put(`${this.apiBase}/Estabelecimento/${config.estabelecimentoId}/configuracao`, config)
      );

      this.config$.next(this.normalizarConfiguracao(config));
      localStorage.setItem('quiosque-config', JSON.stringify(config));
      this.sincronizarStatusComHorarioAtual();
      this.ui.mostrarToast('Configurações salvas com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao salvar configurações', 'erro');
      throw error;
    }
  }

  async removerConfiguracao(estabelecimentoId: number): Promise<void> {
    try {
      await firstValueFrom(
        this.http.delete(`${this.apiBase}/Estabelecimento/${estabelecimentoId}/configuracao`)
      );

      this.config$.next(null);
      localStorage.removeItem('quiosque-config');
      this.ui.mostrarToast('Configuração removida com sucesso!', 'aviso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao remover configuração', 'erro');
      throw error;
    }
  }

  async abrirExpediente(): Promise<void> {
    try {
      this.manualStatusOverride = 'Aberto';
      await this.persistirStatusLoja('Aberto');
      this.ui.mostrarToast('Loja aberta com sucesso!', 'sucesso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao abrir expediente', 'erro');
      throw error;
    }
  }

  async encerrarExpediente(): Promise<void> {
    try {
      this.manualStatusOverride = 'EncerradoManualmente';
      await this.persistirStatusLoja('EncerradoManualmente');
      this.ui.mostrarToast('Expediente encerrado!', 'aviso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao encerrar expediente', 'erro');
      throw error;
    }
  }

  async pausarTemporariamente(): Promise<void> {
    try {
      this.manualStatusOverride = 'Pausado';
      await this.persistirStatusLoja('Pausado');
      this.ui.mostrarToast('Loja pausada temporariamente', 'aviso');
    } catch (error: any) {
      this.ui.mostrarToast('Erro ao pausar loja', 'erro');
      throw error;
    }
  }

  async reabrirLoja(): Promise<void> {
    try {
      this.manualStatusOverride = 'Aberto';
      await this.persistirStatusLoja('Aberto');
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
    this.manualStatusOverride = null;
    this.statusPersistido = null;
    localStorage.removeItem('quiosque-estabelecimento-session');
    localStorage.removeItem('quiosque-config');
    localStorage.removeItem('quiosque-loja-status');
  }

  restaurarSessao(): void {
    const sessaoSalva = localStorage.getItem('quiosque-estabelecimento-session') ?? localStorage.getItem('quiosque-session');
    
    if (sessaoSalva) {
      const sessao = JSON.parse(sessaoSalva) as LoginResponse;
      this.sessao$.next(sessao);
      this.manualStatusOverride = null;
      localStorage.removeItem('quiosque-loja-status');

      if (sessao.estabelecimentoId) {
        void (async () => {
          await this.carregarEstabelecimento(sessao.estabelecimentoId!);
          await this.carregarConfiguracao(sessao.estabelecimentoId!);
        })();
      }
    }
  }

  sincronizarStatusComHorarioAtual(): void {
    if (this.manualStatusOverride) {
      void this.persistirStatusLoja(this.manualStatusOverride);
      return;
    }

    const config = this.config$.value;
    if (!config || !config.horarios || config.horarios.length === 0) {
      void this.persistirStatusLoja('Fechado');
      return;
    }

    const hoje = this.diaSemanaAtual();
    const horarioHoje = config.horarios.find(h => this.normalizarDiaSemana(h.diaSemana) === hoje);
    if (!horarioHoje || !horarioHoje.aberto) {
      if (config.fecharAutomaticamente !== false) {
        void this.persistirStatusLoja('Fechado');
      }
      return;
    }

    const agora = this.minutosAgora();
    const abertura = this.horaParaMinutos(horarioHoje.horarioAbertura);
    const fechamento = this.horaParaMinutos(horarioHoje.horarioFechamento);
    if (abertura === null || fechamento === null) {
      void this.persistirStatusLoja('Fechado');
      return;
    }

    const estaNoHorario = this.estaDentroDoPeriodo(agora, abertura, fechamento);
    if (!estaNoHorario) {
      void this.persistirStatusLoja('Fechado');
      return;
    }

    if (horarioHoje.temIntervalo) {
      const intervaloInicio = this.horaParaMinutos(horarioHoje.intervaloFechaAs ?? null);
      const intervaloFim = this.horaParaMinutos(horarioHoje.intervaloReabreAs ?? null);
      if (intervaloInicio !== null && intervaloFim !== null && this.estaDentroDoPeriodo(agora, intervaloInicio, intervaloFim)) {
        void this.persistirStatusLoja('Fechado');
        return;
      }
    }

    if (this.statusLoja$.value === 'Aberto' || config.abrirAutomaticamente !== false) {
      void this.persistirStatusLoja('Aberto');
    }
  }

  private async persistirStatusLoja(status: StatusLoja): Promise<void> {
    this.statusLoja$.next(status);

    const estabelecimentoId = this.config$.value?.estabelecimentoId
      ?? this.estabelecimento$.value?.id
      ?? this.estabelecimento$.value?.estabelecimentoId
      ?? this.sessao$.value?.estabelecimentoId
      ?? null;

    if (!estabelecimentoId || this.atualizandoStatus || this.statusPersistido === status) {
      return;
    }

    this.atualizandoStatus = true;
    try {
      const atualizado = await firstValueFrom(
        this.http.put<Estabelecimento>(`${this.apiBase}/Estabelecimento/${estabelecimentoId}/status-loja`, { statusLoja: status })
      );

      this.statusPersistido = status;
      this.estabelecimento$.next({
        ...(this.estabelecimento$.value ?? atualizado),
        statusLoja: status
      });
    } finally {
      this.atualizandoStatus = false;
    }
  }

  private ehStatusManual(status: StatusLoja): boolean {
    return status === 'Aberto' || status === 'Pausado' || status === 'EncerradoManualmente';
  }

  private diaSemanaAtual(): string {
    const dias = ['Domingo', 'Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado'];
    return dias[new Date().getDay()];
  }

  private normalizarConfiguracao(config: ConfiguracaoLoja): ConfiguracaoLoja {
    return {
      ...config,
      horarios: (config.horarios ?? []).map(h => ({
        ...h,
        diaSemana: this.diaSemanaLegivel(h.diaSemana) as any
      }))
    };
  }

  private normalizarDiaSemana(dia: string): string {
    return dia
      .replace('TerÃ§a', 'Terca')
      .replace('Terça', 'Terca')
      .replace('SÃ¡bado', 'Sabado')
      .replace('Sábado', 'Sabado')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  private diaSemanaLegivel(dia: string): string {
    const normalizado = this.normalizarDiaSemana(dia);
    const mapa: Record<string, string> = {
      Domingo: 'Domingo',
      Segunda: 'Segunda',
      Terca: 'Terça',
      Quarta: 'Quarta',
      Quinta: 'Quinta',
      Sexta: 'Sexta',
      Sabado: 'Sábado'
    };

    return mapa[normalizado] ?? dia;
  }

  private minutosAgora(): number {
    const agora = new Date();
    return (agora.getHours() * 60) + agora.getMinutes();
  }

  private horaParaMinutos(hora: string | null): number | null {
    if (!hora || !hora.includes(':')) {
      return null;
    }

    const [h, m] = hora.split(':').map(v => Number(v));
    if (Number.isNaN(h) || Number.isNaN(m)) {
      return null;
    }

    return (h * 60) + m;
  }

  private estaDentroDoPeriodo(agora: number, inicio: number, fim: number): boolean {
    if (inicio <= fim) {
      return agora >= inicio && agora <= fim;
    }

    return agora >= inicio || agora <= fim;
  }

  private criarConfiguracaoPadrao(estabelecimentoId: number): ConfiguracaoLoja {
    return {
      estabelecimentoId,
      logo: '',
      banner: '',
      nome: '',
      whatsapp: '',
      instagram: '',
      documento: '',
      endereco: '',
      taxaEntrega: 0,
      raioEntrega: 0,
      tempoMedioPreparo: 0,
      aceitarPedidosAgendados: true,
      aceitarPedidosAte: 30,
      abrirAutomaticamente: true,
      fecharAutomaticamente: true,
      horarios: [
        { diaSemana: 'Segunda', aberto: true, horarioAbertura: '08:00', horarioFechamento: '22:00', temIntervalo: false },
        { diaSemana: 'Terça', aberto: true, horarioAbertura: '08:00', horarioFechamento: '22:00', temIntervalo: false },
        { diaSemana: 'Quarta', aberto: true, horarioAbertura: '08:00', horarioFechamento: '22:00', temIntervalo: false },
        { diaSemana: 'Quinta', aberto: true, horarioAbertura: '08:00', horarioFechamento: '22:00', temIntervalo: false },
        { diaSemana: 'Sexta', aberto: true, horarioAbertura: '08:00', horarioFechamento: '23:00', temIntervalo: false },
        { diaSemana: 'Sábado', aberto: true, horarioAbertura: '10:00', horarioFechamento: '23:00', temIntervalo: false },
        { diaSemana: 'Domingo', aberto: true, horarioAbertura: '10:00', horarioFechamento: '22:00', temIntervalo: false }
      ]
    };
  }
}
