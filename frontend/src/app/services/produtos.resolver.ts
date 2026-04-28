import { Injectable } from '@angular/core';
import { Resolve, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, filter, first } from 'rxjs';
import { AuthService } from './auth.service';
import { CategoriasService, ProdutosService } from './produtos.service';

@Injectable({
  providedIn: 'root'
})
export class ProdutosResolver implements Resolve<boolean> {
  constructor(
    private readonly auth: AuthService,
    private readonly produtosService: ProdutosService,
    private readonly categoriasService: CategoriasService
  ) {}

  async resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Promise<boolean> {
    const sessao = this.auth.getSessao() ?? await firstValueFrom(
      this.auth.getSessao$().pipe(
        filter(sessaoValue => !!sessaoValue?.estabelecimentoId),
        first()
      )
    );

    const estabelecimentoId = sessao?.estabelecimentoId ?? 0;
    if (estabelecimentoId <= 0) {
      return true;
    }

    await Promise.all([
      this.produtosService.carregarProdutos(estabelecimentoId),
      this.categoriasService.carregarCategorias(estabelecimentoId)
    ]).catch(() => null);

    return true;
  }
}
