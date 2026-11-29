/** Tela de entrada: CNPJ + codigo de acesso de 6 digitos. */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';
import { apenasDigitos, cnpjEhValido, formatarCnpj } from '../../core/formato';
import { paraErroApi } from '../../core/http/erro-api';
import type { ErroApi } from '../../core/modelos';

function cnpjValido(controle: AbstractControl): ValidationErrors | null {
  const valor = String(controle.value ?? '');
  if (apenasDigitos(valor).length === 0) {
    return null;
  }
  return cnpjEhValido(valor) ? null : { cnpj: true };
}

@Component({
  selector: 'app-entrada',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entrada.html',
})
export class Entrada {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);

  protected readonly enviando = signal(false);
  protected readonly erro = signal<ErroApi | null>(null);
  protected readonly sessaoExpirada = signal(
    this.rota.snapshot.queryParamMap.get('motivo') === 'sessao',
  );

  protected readonly formulario = this.fb.nonNullable.group({
    cnpj: ['', [Validators.required, cnpjValido]],
    codigo: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected get cnpj() {
    return this.formulario.controls.cnpj;
  }

  protected get codigo() {
    return this.formulario.controls.codigo;
  }

  protected mascararCnpj(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const noFim = campo.selectionStart === campo.value.length;

    const formatado = formatarCnpj(campo.value);
    this.cnpj.setValue(formatado, { emitEvent: false });
    campo.value = formatado;

    if (noFim) {
      campo.setSelectionRange(formatado.length, formatado.length);
    }
  }

  protected somenteDigitos(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const limpo = apenasDigitos(campo.value).slice(0, 6);

    this.codigo.setValue(limpo, { emitEvent: false });
    campo.value = limpo;
  }

  protected enviar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.enviando()) {
      return;
    }

    this.enviando.set(true);
    this.erro.set(null);

    const { cnpj, codigo } = this.formulario.getRawValue();

    this.auth.entrar(apenasDigitos(cnpj), codigo).subscribe({
      next: () => {
        const destino = this.rota.snapshot.queryParamMap.get('destino');
        void this.router.navigateByUrl(destino ?? '/contratos');
      },
      error: (falha: unknown) => {
        this.enviando.set(false);
        this.erro.set(paraErroApi(falha));
      },
    });
  }
}
