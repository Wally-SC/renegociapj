/** Testes das mascaras e das datas usadas na jornada. */
const Formato = require('../prototipo/js/formato.js');

describe('formatarCnpj', () => {
  it('formata os 14 digitos', () => {
    expect(Formato.formatarCnpj('12345678000190')).toBe('12.345.678/0001-90');
  });

  it('ignora o que nao e digito, inclusive em texto colado', () => {
    expect(Formato.formatarCnpj(' 12.345.678/0001-90 ')).toBe('12.345.678/0001-90');
    expect(Formato.formatarCnpj('CNPJ: 12345678000190!')).toBe('12.345.678/0001-90');
  });

  it('formata entradas parciais durante a digitacao', () => {
    expect(Formato.formatarCnpj('123')).toBe('12.3');
    expect(Formato.formatarCnpj('12345678')).toBe('12.345.678');
  });

  it('devolve vazio quando apagam tudo', () => {
    expect(Formato.formatarCnpj('')).toBe('');
    expect(Formato.formatarCnpj('abc')).toBe('');
    expect(Formato.formatarCnpj(null)).toBe('');
  });

  it('descarta digitos acima de 14', () => {
    expect(Formato.formatarCnpj('123456780001909999')).toBe('12.345.678/0001-90');
  });
});

describe('validacoes de entrada', () => {
  it('exige 14 digitos no CNPJ', () => {
    expect(Formato.cnpjTemTamanhoValido('12.345.678/0001-90')).toBe(true);
    expect(Formato.cnpjTemTamanhoValido('1234567800019')).toBe(false);
  });

  it('exige 6 digitos no codigo de acesso', () => {
    expect(Formato.codigoTemTamanhoValido('123456')).toBe(true);
    expect(Formato.codigoTemTamanhoValido('12345')).toBe(false);
    expect(Formato.codigoTemTamanhoValido('1234567')).toBe(false);
  });
});

describe('textoParaCentavos', () => {
  it('le da direita para a esquerda', () => {
    expect(Formato.textoParaCentavos('1')).toBe(1);
    expect(Formato.textoParaCentavos('1234')).toBe(1234);
  });

  it('aceita texto colado com simbolo e pontuacao', () => {
    expect(Formato.textoParaCentavos('R$ 1.234,56')).toBe(123456);
  });

  it('devolve zero quando apagam tudo', () => {
    expect(Formato.textoParaCentavos('')).toBe(0);
    expect(Formato.textoParaCentavos('R$')).toBe(0);
  });
});

describe('datas', () => {
  it('formata ISO para o padrao brasileiro', () => {
    expect(Formato.formatarData('2026-12-04')).toBe('04/12/2026');
  });

  it('soma dias uteis pulando o fim de semana', () => {
    /* 2026-11-27 e uma sexta: 5 dias uteis caem na sexta seguinte. */
    const resultado = Formato.somarDiasUteis(new Date('2026-11-27T12:00:00'), 5);

    expect(Formato.paraIso(resultado)).toBe('2026-12-04');
  });

  it('mantem o dia do mes ao somar meses', () => {
    expect(Formato.somarMeses('2026-12-04', 1)).toBe('2027-01-04');
    expect(Formato.somarMeses('2026-12-04', 3)).toBe('2027-03-04');
  });

  it('encurta para o ultimo dia quando o mes nao tem aquele dia', () => {
    expect(Formato.somarMeses('2026-12-31', 2)).toBe('2027-02-28');
  });
});
