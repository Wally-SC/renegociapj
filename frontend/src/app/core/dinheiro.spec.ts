/**
 * Regras de dinheiro. A regra 1 do projeto — a soma das parcelas fecha com o
 * total ao centavo, com a sobra na primeira — e teste obrigatorio.
 */
import {
  calcularDesconto,
  dividirParcelas,
  formatarCentavos,
  formatarReal,
  montarOpcao,
  montarOpcoes,
  parcelasDaOpcao,
  PARCELA_MINIMA_CENTAVOS,
  prazoMaximo,
  prazosPermitidos,
  PRAZOS,
  somar,
} from './dinheiro';

describe('dividirParcelas', () => {
  it('soma exatamente o valor dividido, mesmo com resto', () => {
    const parcelas = dividirParcelas(1000, 3);

    expect(parcelas).toEqual([334, 333, 333]);
    expect(somar(parcelas)).toBe(1000);
  });

  it('coloca toda a sobra do arredondamento na primeira parcela', () => {
    const parcelas = dividirParcelas(100_001, 12);
    const [primeira, ...demais] = parcelas;

    expect(new Set(demais).size).toBe(1);
    expect(primeira).toBe(demais[0] + (100_001 % 12));
    expect(somar(parcelas)).toBe(100_001);
  });

  it('fecha ao centavo para qualquer valor e qualquer prazo da tabela', () => {
    for (let valor = 0; valor <= 5000; valor += 7) {
      for (const prazo of PRAZOS) {
        const parcelas = dividirParcelas(valor, prazo);

        expect(parcelas).toHaveLength(prazo);
        expect(somar(parcelas)).toBe(valor);
        expect(parcelas.every((parcela) => Number.isInteger(parcela))).toBe(true);
      }
    }
  });

  it('nao aceita valor fracionado nem prazo invalido', () => {
    expect(() => dividirParcelas(10.5, 2)).toThrow(TypeError);
    expect(() => dividirParcelas(-1, 2)).toThrow(TypeError);
    expect(() => dividirParcelas(1000, 0)).toThrow(RangeError);
  });
});

describe('calcularDesconto', () => {
  it('aplica a tabela de desconto de cada prazo', () => {
    expect(calcularDesconto(100_000, 1).percentualDesconto).toBe(40);
    expect(calcularDesconto(100_000, 6).percentualDesconto).toBe(25);
    expect(calcularDesconto(100_000, 12).percentualDesconto).toBe(15);
    expect(calcularDesconto(100_000, 24).percentualDesconto).toBe(0);
  });

  it('desconto mais valor com desconto sempre reconstroem o total', () => {
    for (const total of [1, 7, 333, 99_999, 1_245_000, 3_420_001]) {
      for (const prazo of PRAZOS) {
        const resultado = calcularDesconto(total, prazo);

        expect(resultado.descontoCentavos + resultado.totalComDescontoCentavos).toBe(total);
        expect(Number.isInteger(resultado.descontoCentavos)).toBe(true);
      }
    }
  });

  it('recusa prazo fora da tabela', () => {
    expect(() => calcularDesconto(100_000, 10)).toThrow(RangeError);
  });
});

describe('prazoMaximo e prazosPermitidos', () => {
  it('mantem 24x ate 360 dias em aberto', () => {
    expect(prazoMaximo(0)).toBe(24);
    expect(prazoMaximo(360)).toBe(24);
    expect(prazosPermitidos(360)).toEqual([1, 6, 12, 24]);
  });

  it('cai para 12x acima de 360 dias em aberto', () => {
    expect(prazoMaximo(361)).toBe(12);
    expect(prazoMaximo(412)).toBe(12);
    expect(prazosPermitidos(412)).toEqual([1, 6, 12]);
  });
});

describe('montarOpcao', () => {
  it('monta a opcao com as parcelas fechando no total com desconto', () => {
    const opcao = montarOpcao(1_245_000, 12);

    expect(opcao.percentualDesconto).toBe(15);
    expect(opcao.descontoCentavos).toBe(186_750);
    expect(opcao.totalComDescontoCentavos).toBe(1_058_250);
    expect(opcao.valorPrimeiraParcelaCentavos).toBe(88_193);
    expect(opcao.valorParcelaCentavos).toBe(88_187);
    expect(somar(parcelasDaOpcao(opcao))).toBe(opcao.totalComDescontoCentavos);
  });
});

describe('parcelasDaOpcao', () => {
  it('reconstroi a lista a partir do que a API devolveu, sem recalcular', () => {
    const opcao = {
      qtdParcelas: 4,
      percentualDesconto: 0,
      descontoCentavos: 0,
      totalComDescontoCentavos: 403,
      valorPrimeiraParcelaCentavos: 103,
      valorParcelaCentavos: 100,
    };

    expect(parcelasDaOpcao(opcao)).toEqual([103, 100, 100, 100]);
    expect(somar(parcelasDaOpcao(opcao))).toBe(opcao.totalComDescontoCentavos);
  });
});

describe('montarOpcoes', () => {
  it('descarta prazos cuja parcela fica abaixo de R$ 100,00', () => {
    /* R$ 1.800,00 em 24x daria R$ 75,00 por parcela: o 24x sai da lista. */
    expect(montarOpcoes(180_000, 40).map((opcao) => opcao.qtdParcelas)).toEqual([1, 6, 12]);
  });

  it('respeita o teto de prazo do atraso alto', () => {
    const prazos = montarOpcoes(890_000, 412).map((opcao) => opcao.qtdParcelas);

    expect(prazos).toEqual([1, 6, 12]);
    expect(prazos).not.toContain(24);
  });

  it('nao devolve nenhuma opcao quando nem o pagamento unico alcanca o minimo', () => {
    /* R$ 150,00 com 40% de desconto da R$ 90,00, abaixo da parcela minima. */
    expect(montarOpcoes(15_000, 10)).toEqual([]);
  });

  it('toda opcao devolvida tem parcela maior ou igual ao minimo e soma exata', () => {
    for (const total of [180_000, 890_000, 1_245_000, 3_420_000]) {
      for (const opcao of montarOpcoes(total, 90)) {
        expect(opcao.valorParcelaCentavos).toBeGreaterThanOrEqual(PARCELA_MINIMA_CENTAVOS);
        expect(somar(parcelasDaOpcao(opcao))).toBe(opcao.totalComDescontoCentavos);
      }
    }
  });
});

describe('formatacao', () => {
  it('formata centavos no padrao brasileiro', () => {
    expect(formatarCentavos(0)).toBe('0,00');
    expect(formatarCentavos(7)).toBe('0,07');
    expect(formatarCentavos(100)).toBe('1,00');
    expect(formatarCentavos(1_245_000)).toBe('12.450,00');
    expect(formatarCentavos(123_456_789)).toBe('1.234.567,89');
  });

  it('prefixa com real', () => {
    expect(formatarReal(1_058_250)).toBe('R$ 10.582,50');
  });
});
