/**
 * Teste de componente do money-input: o contrato com o formulario e que o
 * valor seja sempre centavos inteiros, e que apagar tudo devolva null.
 */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

import { MoneyInput } from './money-input';

@Component({
  imports: [ReactiveFormsModule, MoneyInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-money-input campoId="valor" [formControl]="controle" />`,
})
class Hospedeiro {
  readonly controle = new FormControl<number | null>(null);
}

describe('MoneyInput', () => {
  let fixture: ComponentFixture<Hospedeiro>;
  let hospedeiro: Hospedeiro;

  function campo(): HTMLInputElement {
    return fixture.debugElement.query(By.css('input')).nativeElement as HTMLInputElement;
  }

  function digitar(texto: string): void {
    const entrada = campo();
    entrada.value = texto;
    entrada.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Hospedeiro] }).compileComponents();

    fixture = TestBed.createComponent(Hospedeiro);
    hospedeiro = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('comeca vazio quando o controle e null', () => {
    expect(campo().value).toBe('');
    expect(hospedeiro.controle.value).toBeNull();
  });

  it('monta o valor da direita para a esquerda', () => {
    digitar('1');
    expect(hospedeiro.controle.value).toBe(1);
    expect(campo().value).toBe('R$ 0,01');

    digitar('R$ 0,0112');
    expect(hospedeiro.controle.value).toBe(112);
    expect(campo().value).toBe('R$ 1,12');
  });

  it('aceita texto colado com simbolo e pontuacao', () => {
    digitar('R$ 1.234,56');

    expect(hospedeiro.controle.value).toBe(123_456);
    expect(campo().value).toBe('R$ 1.234,56');
  });

  it('apagar tudo devolve null, nao zero', () => {
    digitar('R$ 1.234,56');
    expect(hospedeiro.controle.value).toBe(123_456);

    digitar('');

    expect(hospedeiro.controle.value).toBeNull();
    expect(campo().value).toBe('');
  });

  it('escreve o valor vindo do formulario ja formatado', () => {
    hospedeiro.controle.setValue(1_058_250);
    fixture.detectChanges();

    expect(campo().value).toBe('R$ 10.582,50');
  });

  it('o valor no formulario e sempre inteiro em centavos', () => {
    digitar('99999999');

    const valor = hospedeiro.controle.value;
    expect(typeof valor).toBe('number');
    expect(Number.isInteger(valor)).toBe(true);
  });

  it('desabilita o campo quando o controle e desabilitado', () => {
    hospedeiro.controle.disable();
    fixture.detectChanges();

    expect(campo().disabled).toBe(true);
  });

  it('liga o id recebido ao input, para o label do formulario', () => {
    expect(campo().id).toBe('valor');
  });
});
