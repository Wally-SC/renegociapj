/**
 * formato.js — mascaras e formatacao de texto.
 * Na Etapa 2 isso vira os pipes `cnpj` e `centavos` e o componente money-input.
 */
(function (raiz) {
  'use strict';

  /**
   * Mantem apenas digitos de uma string. Serve tambem para texto colado.
   * @param {string} texto
   * @returns {string}
   */
  function apenasDigitos(texto) {
    return String(texto == null ? '' : texto).replace(/\D+/g, '');
  }

  /**
   * CNPJ em 14 digitos para 00.000.000/0000-00.
   * Entradas parciais sao formatadas ate onde da, para uso durante a digitacao.
   * @param {string} valor
   * @returns {string}
   */
  function formatarCnpj(valor) {
    var d = apenasDigitos(valor).slice(0, 14);
    if (d.length === 0) {
      return '';
    }

    var saida = d.slice(0, 2);
    if (d.length > 2) {
      saida += '.' + d.slice(2, 5);
    }
    if (d.length > 5) {
      saida += '.' + d.slice(5, 8);
    }
    if (d.length > 8) {
      saida += '/' + d.slice(8, 12);
    }
    if (d.length > 12) {
      saida += '-' + d.slice(12, 14);
    }
    return saida;
  }

  /**
   * CNPJ tem 14 digitos. O prototipo nao valida digito verificador:
   * a validacao real fica no backend da Etapa 3.
   * @param {string} valor
   * @returns {boolean}
   */
  function cnpjTemTamanhoValido(valor) {
    return apenasDigitos(valor).length === 14;
  }

  /**
   * Codigo de acesso: 6 digitos numericos. Qualquer combinacao vale no mock.
   * @param {string} valor
   * @returns {boolean}
   */
  function codigoTemTamanhoValido(valor) {
    return /^\d{6}$/.test(apenasDigitos(valor));
  }

  /**
   * Converte o que o usuario digitou num campo de dinheiro para centavos.
   * Digitar da direita para a esquerda: "1234" -> 1234 centavos -> R$ 12,34.
   * @param {string} texto
   * @returns {number} centavos inteiros
   */
  function textoParaCentavos(texto) {
    var d = apenasDigitos(texto).slice(0, 12);
    return d.length === 0 ? 0 : parseInt(d, 10);
  }

  /**
   * Data ISO (AAAA-MM-DD) para DD/MM/AAAA.
   * @param {string} iso
   * @returns {string}
   */
  function formatarData(iso) {
    var partes = String(iso == null ? '' : iso)
      .slice(0, 10)
      .split('-');
    if (partes.length !== 3) {
      return '';
    }
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }

  /**
   * Soma dias uteis a uma data, pulando sabado e domingo.
   * Usada para o vencimento da primeira parcela (5 dias uteis).
   * @param {Date} data
   * @param {number} diasUteis
   * @returns {Date}
   */
  function somarDiasUteis(data, diasUteis) {
    var resultado = new Date(data.getTime());
    var restantes = diasUteis;

    while (restantes > 0) {
      resultado.setDate(resultado.getDate() + 1);
      var diaDaSemana = resultado.getDay();
      if (diaDaSemana !== 0 && diaDaSemana !== 6) {
        restantes--;
      }
    }
    return resultado;
  }

  /**
   * Data para AAAA-MM-DD.
   * @param {Date} data
   * @returns {string}
   */
  function paraIso(data) {
    var mes = String(data.getMonth() + 1).padStart(2, '0');
    var dia = String(data.getDate()).padStart(2, '0');
    return data.getFullYear() + '-' + mes + '-' + dia;
  }

  /**
   * Mesmo dia do mes, n meses adiante. Usada no calendario das parcelas.
   * @param {string} iso
   * @param {number} meses
   * @returns {string}
   */
  function somarMeses(iso, meses) {
    var base = new Date(iso + 'T12:00:00');
    var dia = base.getDate();
    base.setDate(1);
    base.setMonth(base.getMonth() + meses);

    var ultimoDia = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    base.setDate(Math.min(dia, ultimoDia));

    return paraIso(base);
  }

  var api = {
    apenasDigitos: apenasDigitos,
    formatarCnpj: formatarCnpj,
    cnpjTemTamanhoValido: cnpjTemTamanhoValido,
    codigoTemTamanhoValido: codigoTemTamanhoValido,
    textoParaCentavos: textoParaCentavos,
    formatarData: formatarData,
    somarDiasUteis: somarDiasUteis,
    somarMeses: somarMeses,
    paraIso: paraIso
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    raiz.Formato = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
