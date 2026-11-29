/** Mascaras, validacao de CNPJ e datas da jornada. */
import {
  apenasDigitos,
  cnpjEhValido,
  codigoEhValido,
  formatarCnpj,
  formatarData,
  paraIso,
  somarDiasUteis,
  somarMeses,
  textoParaCentavos,
} from './formato';

describe('formatarCnpj', () => {
  it('formata os 14 digitos', () => {
    expect(formatarCnpj('12345678000195')).toBe('12.345.678/0001-95');
  });

  it('ignora o que nao e digito, inclusive em texto colado', () => {
    expect(formatarCnpj(' 12.345.678/0001-95 ')).toBe('12.345.678/0001-95');
    expect(formatarCnpj('CNPJ: 12345678000195!')).toBe('12.345.678/0001-95');
  });

  it('formata entradas parciais durante a digitacao', () => {
    expect(formatarCnpj('123')).toBe('12.3');
    expect(formatarCnpj('12345678')).toBe('12.345.678');
  });

  it('devolve vazio quando apagam tudo', () => {
    expect(formatarCnpj('')).toBe('');
    expect(formatarCnpj('abc')).toBe('');
    expect(formatarCnpj(null)).toBe('');
  });

  it('descarta digitos acima de 14', () => {
    expect(formatarCnpj('123456780001959999')).toBe('12.345.678/0001-95');
  });
});

describe('cnpjEhValido', () => {
  it('aceita o CNPJ da demonstracao', () => {
    expect(cnpjEhValido('12.345.678/0001-95')).toBe(true);
    expect(cnpjEhValido('12345678000195')).toBe(true);
  });

  it('recusa digito verificador errado', () => {
    expect(cnpjEhValido('12345678000190')).toBe(false);
    expect(cnpjEhValido('12345678000194')).toBe(false);
  });

  it('recusa tamanho errado e sequencias repetidas', () => {
    expect(cnpjEhValido('1234567800019')).toBe(false);
    expect(cnpjEhValido('00000000000000')).toBe(false);
    expect(cnpjEhValido('')).toBe(false);
  });
});

describe('codigoEhValido', () => {
  it('exige exatamente 6 digitos', () => {
    expect(codigoEhValido('123456')).toBe(true);
    expect(codigoEhValido('12345')).toBe(false);
    expect(codigoEhValido('1234567')).toBe(false);
  });
});

describe('textoParaCentavos', () => {
  it('le da direita para a esquerda', () => {
    expect(textoParaCentavos('1')).toBe(1);
    expect(textoParaCentavos('1234')).toBe(1234);
  });

  it('aceita texto colado com simbolo e pontuacao', () => {
    expect(textoParaCentavos('R$ 1.234,56')).toBe(123_456);
  });

  it('devolve zero quando nao sobra digito', () => {
    expect(textoParaCentavos('')).toBe(0);
    expect(textoParaCentavos('R$')).toBe(0);
  });
});

describe('apenasDigitos', () => {
  it('limpa qualquer pontuacao', () => {
    expect(apenasDigitos('R$ 1.234,56')).toBe('123456');
    expect(apenasDigitos(undefined)).toBe('');
  });
});

describe('datas', () => {
  it('formata ISO para o padrao brasileiro', () => {
    expect(formatarData('2026-12-04')).toBe('04/12/2026');
  });

  it('soma dias uteis pulando o fim de semana', () => {
    /* 2026-11-27 e uma sexta: 5 dias uteis caem na sexta seguinte. */
    expect(paraIso(somarDiasUteis(new Date('2026-11-27T12:00:00'), 5))).toBe('2026-12-04');
  });

  it('mantem o dia do mes ao somar meses', () => {
    expect(somarMeses('2026-12-04', 1)).toBe('2027-01-04');
    expect(somarMeses('2026-12-04', 3)).toBe('2027-03-04');
  });

  it('encurta para o ultimo dia quando o mes nao tem aquele dia', () => {
    expect(somarMeses('2026-12-31', 2)).toBe('2027-02-28');
  });
});
