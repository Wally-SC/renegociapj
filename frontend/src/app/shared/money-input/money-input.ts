/**
 * Campo de dinheiro em centavos.
 *
 * O valor do formulario e sempre inteiro em centavos (ou null quando vazio):
 * a mascara e so apresentacao. Digitacao da direita para a esquerda, texto
 * colado aceito com qualquer pontuacao, e apagar tudo devolve null em vez de
 * zero — "vazio" e "R$ 0,00" sao coisas diferentes.
 */
import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';

import { formatarCentavos } from '../../core/dinheiro';
import { apenasDigitos, textoParaCentavos } from '../../core/formato';

@Component({
  selector: 'app-money-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MoneyInput),
      multi: true,
    },
  ],
  template: `
    <input
      class="campo__entrada numero"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      [id]="campoId()"
      [attr.aria-describedby]="descritoPor() || null"
      [attr.aria-invalid]="invalido() ? 'true' : null"
      [disabled]="desabilitado()"
      [value]="texto()"
      [placeholder]="placeholder()"
      (input)="aoDigitar($event)"
      (blur)="aoSair()"
    />
  `,
})
export class MoneyInput implements ControlValueAccessor {
  readonly campoId = input.required<string>();
  readonly descritoPor = input<string>('');
  readonly invalido = input(false);
  readonly placeholder = input('R$ 0,00');

  protected readonly texto = signal('');
  protected readonly desabilitado = signal(false);

  private aoMudar: (valor: number | null) => void = () => undefined;
  private aoTocar: () => void = () => undefined;

  writeValue(valor: number | null): void {
    this.texto.set(valor == null ? '' : `R$ ${formatarCentavos(valor)}`);
  }

  registerOnChange(fn: (valor: number | null) => void): void {
    this.aoMudar = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.aoTocar = fn;
  }

  setDisabledState(desabilitado: boolean): void {
    this.desabilitado.set(desabilitado);
  }

  protected aoDigitar(evento: Event): void {
    const bruto = (evento.target as HTMLInputElement).value;
    const digitos = apenasDigitos(bruto);

    /* Apagou tudo: o campo fica vazio e o valor vira null, nao zero. */
    if (digitos.length === 0) {
      this.texto.set('');
      this.aoMudar(null);
      return;
    }

    const centavos = textoParaCentavos(digitos);
    this.texto.set(`R$ ${formatarCentavos(centavos)}`);
    this.aoMudar(centavos);
  }

  protected aoSair(): void {
    this.aoTocar();
  }
}
