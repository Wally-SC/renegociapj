/**
 * Mascaras, validacoes e datas. Portado de prototipo/js/formato.js.
 * Os pipes `cnpj` e `centavos` e o componente money-input usam este modulo.
 */

/** Mantem apenas digitos. Serve tambem para texto colado. */
export function apenasDigitos(texto: string | null | undefined): string {
  return String(texto ?? '').replace(/\D+/g, '');
}

/**
 * CNPJ para 00.000.000/0000-00. Entradas parciais sao formatadas ate onde da,
 * para uso durante a digitacao.
 */
export function formatarCnpj(valor: string | null | undefined): string {
  const d = apenasDigitos(valor).slice(0, 14);
  if (d.length === 0) {
    return '';
  }

  let saida = d.slice(0, 2);
  if (d.length > 2) {
    saida += `.${d.slice(2, 5)}`;
  }
  if (d.length > 5) {
    saida += `.${d.slice(5, 8)}`;
  }
  if (d.length > 8) {
    saida += `/${d.slice(8, 12)}`;
  }
  if (d.length > 12) {
    saida += `-${d.slice(12, 14)}`;
  }
  return saida;
}

function digitoVerificador(base: string): string {
  const pesos = Array.from({ length: base.length }, (_, i) => {
    const peso = base.length + 1 - i;
    return peso > 9 ? peso - 8 : peso;
  });

  const soma = base
    .split('')
    .reduce((total, digito, indice) => total + Number(digito) * pesos[indice], 0);

  const resto = soma % 11;
  return resto < 2 ? '0' : String(11 - resto);
}

/**
 * CNPJ valido: 14 digitos, nao todos iguais, com os dois digitos
 * verificadores corretos.
 */
export function cnpjEhValido(valor: string | null | undefined): boolean {
  const d = apenasDigitos(valor);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) {
    return false;
  }

  const base = d.slice(0, 12);
  const primeiro = digitoVerificador(base);
  const segundo = digitoVerificador(base + primeiro);

  return d.slice(12) === primeiro + segundo;
}

/** Codigo de acesso: 6 digitos numericos. Qualquer combinacao vale no mock. */
export function codigoEhValido(valor: string | null | undefined): boolean {
  return /^\d{6}$/.test(apenasDigitos(valor));
}

/**
 * Converte o texto de um campo de dinheiro para centavos. Digitado da direita
 * para a esquerda: "1234" -> 1234 centavos -> R$ 12,34.
 */
export function textoParaCentavos(texto: string | null | undefined): number {
  const d = apenasDigitos(texto).slice(0, 12);
  return d.length === 0 ? 0 : Number.parseInt(d, 10);
}

/** Data ISO (AAAA-MM-DD) para DD/MM/AAAA. */
export function formatarData(iso: string | null | undefined): string {
  const partes = String(iso ?? '')
    .slice(0, 10)
    .split('-');
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : '';
}

/** Data para AAAA-MM-DD. */
export function paraIso(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

/** Soma dias uteis, pulando sabado e domingo. */
export function somarDiasUteis(data: Date, diasUteis: number): Date {
  const resultado = new Date(data.getTime());
  let restantes = diasUteis;

  while (restantes > 0) {
    resultado.setDate(resultado.getDate() + 1);
    const diaDaSemana = resultado.getDay();
    if (diaDaSemana !== 0 && diaDaSemana !== 6) {
      restantes--;
    }
  }
  return resultado;
}

/** Mesmo dia do mes, n meses adiante; ultimo dia quando o mes nao tem aquele dia. */
export function somarMeses(iso: string, meses: number): string {
  const base = new Date(`${iso}T12:00:00`);
  const dia = base.getDate();

  base.setDate(1);
  base.setMonth(base.getMonth() + meses);

  const ultimoDia = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  base.setDate(Math.min(dia, ultimoDia));

  return paraIso(base);
}
