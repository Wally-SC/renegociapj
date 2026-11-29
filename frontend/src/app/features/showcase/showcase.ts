/**
 * Pagina de referencia da Etapa 2: os tres estados de tela e o money-input.
 *
 * Nenhuma tela da jornada recebe valor em dinheiro — simular e escolha por
 * radio —, entao o componente mora aqui em vez de virar funcionalidade que
 * ninguem pediu.
 */
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { limparTudo } from '../../core/mock/armazem';
import type { ErroApi } from '../../core/modelos';
import { MoneyInput } from '../../shared/money-input/money-input';
import { CentavosPipe } from '../../shared/pipes/centavos.pipe';
import { CnpjPipe } from '../../shared/pipes/cnpj.pipe';
import { Esqueleto } from '../../shared/ui/esqueleto';
import { EstadoErro } from '../../shared/ui/estado-erro';
import { EstadoVazio } from '../../shared/ui/estado-vazio';

const ERRO_EXEMPLO: ErroApi = {
  codigo: 'ERRO_INTERNO',
  mensagem: 'Algo falhou do nosso lado. Tente novamente em alguns instantes.',
};

@Component({
  selector: 'app-showcase',
  imports: [
    ReactiveFormsModule,
    MoneyInput,
    CentavosPipe,
    CnpjPipe,
    Esqueleto,
    EstadoErro,
    EstadoVazio,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './showcase.html',
})
export class Showcase {
  private readonly router = inject(Router);

  protected readonly erroExemplo = ERRO_EXEMPLO;
  protected readonly cnpjExemplo = '12345678000195';

  protected readonly valor = new FormControl<number | null>(250_000);
  protected readonly valorAtual = signal<number | null>(250_000);
  protected readonly ehNulo = computed(() => this.valorAtual() === null);

  constructor() {
    this.valor.valueChanges.subscribe((valor) => this.valorAtual.set(valor));
  }

  protected desabilitar(): void {
    if (this.valor.disabled) {
      this.valor.enable();
    } else {
      this.valor.disable();
    }
  }

  protected recomecar(): void {
    limparTudo();
    void this.router.navigate(['/contratos']);
  }
}
