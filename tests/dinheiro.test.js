/**
 * Testes das regras de dinheiro. A regra 1 do projeto (a soma das parcelas
 * fecha com o total ao centavo, com a sobra na primeira) e obrigatoria.
 */
const Dinheiro = require('../prototipo/js/dinheiro.js');

describe('dividirParcelas', () => {
  it('soma exatamente o valor dividido, mesmo com resto', () => {
    const parcelas = Dinheiro.dividirParcelas(1000, 3);

    expect(parcelas).toEqual([334, 333, 333]);
    expect(Dinheiro.somar(parcelas)).toBe(1000);
  });

  it('coloca toda a sobra do arredondamento na primeira parcela', () => {
    const parcelas = Dinheiro.dividirParcelas(100001, 12);
    const primeira = parcelas[0];
    const demais = parcelas.slice(1);

    expect(new Set(demais).size).toBe(1);
    expect(primeira).toBe(demais[0] + (100001 % 12));
    expect(Dinheiro.somar(parcelas)).toBe(100001);
  });

  it('fecha ao centavo para qualquer valor e qualquer prazo da tabela', () => {
    for (let valor = 0; valor <= 5000; valor += 7) {
      Dinheiro.PRAZOS.forEach((prazo) => {
        const parcelas = Dinheiro.dividirParcelas(valor, prazo);

        expect(parcelas).toHaveLength(prazo);
        expect(Dinheiro.somar(parcelas)).toBe(valor);
        expect(parcelas.every((parcela) => Number.isInteger(parcela))).toBe(true);
      });
    }
  });

  it('nao aceita valor fracionado nem prazo invalido', () => {
    expect(() => Dinheiro.dividirParcelas(10.5, 2)).toThrow(TypeError);
    expect(() => Dinheiro.dividirParcelas(-1, 2)).toThrow(TypeError);
    expect(() => Dinheiro.dividirParcelas(1000, 0)).toThrow(RangeError);
  });
});

describe('calcularDesconto', () => {
  it('aplica a tabela de desconto de cada prazo', () => {
    expect(Dinheiro.calcularDesconto(100000, 1).percentualDesconto).toBe(40);
    expect(Dinheiro.calcularDesconto(100000, 6).percentualDesconto).toBe(25);
    expect(Dinheiro.calcularDesconto(100000, 12).percentualDesconto).toBe(15);
    expect(Dinheiro.calcularDesconto(100000, 24).percentualDesconto).toBe(0);
  });

  it('desconto mais valor com desconto sempre reconstroem o total', () => {
    [1, 7, 333, 99999, 1245000, 3420001].forEach((total) => {
      Dinheiro.PRAZOS.forEach((prazo) => {
        const resultado = Dinheiro.calcularDesconto(total, prazo);

        expect(resultado.descontoCentavos + resultado.totalComDescontoCentavos).toBe(total);
        expect(Number.isInteger(resultado.descontoCentavos)).toBe(true);
      });
    });
  });

  it('recusa prazo fora da tabela', () => {
    expect(() => Dinheiro.calcularDesconto(100000, 10)).toThrow(RangeError);
  });
});

describe('prazoMaximo e prazosPermitidos', () => {
  it('mantem 24x ate 360 dias em aberto', () => {
    expect(Dinheiro.prazoMaximo(0)).toBe(24);
    expect(Dinheiro.prazoMaximo(360)).toBe(24);
    expect(Dinheiro.prazosPermitidos(360)).toEqual([1, 6, 12, 24]);
  });

  it('cai para 12x acima de 360 dias em aberto', () => {
    expect(Dinheiro.prazoMaximo(361)).toBe(12);
    expect(Dinheiro.prazoMaximo(412)).toBe(12);
    expect(Dinheiro.prazosPermitidos(412)).toEqual([1, 6, 12]);
  });
});

describe('montarOpcao', () => {
  it('monta a opcao com as parcelas fechando no total com desconto', () => {
    const opcao = Dinheiro.montarOpcao(1245000, 12);

    expect(opcao.percentualDesconto).toBe(15);
    expect(opcao.descontoCentavos).toBe(186750);
    expect(opcao.totalComDescontoCentavos).toBe(1058250);
    expect(opcao.parcelasCentavos).toHaveLength(12);
    expect(Dinheiro.somar(opcao.parcelasCentavos)).toBe(opcao.totalComDescontoCentavos);
    expect(opcao.valorPrimeiraParcelaCentavos).toBeGreaterThanOrEqual(opcao.valorParcelaCentavos);
  });
});

describe('montarOpcoes', () => {
  it('descarta prazos cuja parcela fica abaixo de R$ 100,00', () => {
    /* R$ 1.800,00 em 24x daria R$ 75,00 por parcela: o 24x sai da lista. */
    const prazos = Dinheiro.montarOpcoes(180000, 40).map((opcao) => opcao.qtdParcelas);

    expect(prazos).toEqual([1, 6, 12]);
  });

  it('respeita o teto de prazo do atraso alto', () => {
    const prazos = Dinheiro.montarOpcoes(890000, 412).map((opcao) => opcao.qtdParcelas);

    expect(prazos).toEqual([1, 6, 12]);
    expect(prazos).not.toContain(24);
  });

  it('nao devolve nenhuma opcao quando nem o pagamento unico alcanca o minimo', () => {
    /* R$ 150,00 com 40% de desconto da R$ 90,00, abaixo da parcela minima. */
    expect(Dinheiro.montarOpcoes(15000, 10)).toEqual([]);
  });

  it('toda opcao devolvida tem parcela maior ou igual ao minimo e soma exata', () => {
    [180000, 890000, 1245000, 3420000].forEach((total) => {
      Dinheiro.montarOpcoes(total, 90).forEach((opcao) => {
        expect(opcao.valorParcelaCentavos).toBeGreaterThanOrEqual(Dinheiro.PARCELA_MINIMA_CENTAVOS);
        expect(Dinheiro.somar(opcao.parcelasCentavos)).toBe(opcao.totalComDescontoCentavos);
      });
    });
  });
});

describe('formatacao', () => {
  it('formata centavos no padrao brasileiro', () => {
    expect(Dinheiro.formatarCentavos(0)).toBe('0,00');
    expect(Dinheiro.formatarCentavos(7)).toBe('0,07');
    expect(Dinheiro.formatarCentavos(100)).toBe('1,00');
    expect(Dinheiro.formatarCentavos(1245000)).toBe('12.450,00');
    expect(Dinheiro.formatarCentavos(123456789)).toBe('1.234.567,89');
  });

  it('prefixa com real', () => {
    expect(Dinheiro.formatarReal(1058250)).toBe('R$ 10.582,50');
  });
});
