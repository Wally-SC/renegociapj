/**
 * JWT simulado. Mesma forma do token que a Lambda vai emitir na Etapa 3
 * (header.payload.assinatura, HS256), mas com assinatura fixa: o mock nao
 * tem segredo e nao precisa de um.
 */
export const VALIDADE_TOKEN_SEGUNDOS = 1800;

interface CargaToken {
  readonly sub: string;
  readonly iat: number;
  readonly exp: number;
  readonly iss: 'renegociapj';
}

function paraBase64Url(texto: string): string {
  return btoa(texto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(texto: string): string {
  const preenchido = texto.replace(/-/g, '+').replace(/_/g, '/');
  return atob(preenchido.padEnd(Math.ceil(preenchido.length / 4) * 4, '='));
}

export function emitirToken(cnpj: string): string {
  const agora = Math.floor(Date.now() / 1000);
  const carga: CargaToken = {
    sub: cnpj,
    iat: agora,
    exp: agora + VALIDADE_TOKEN_SEGUNDOS,
    iss: 'renegociapj',
  };

  const cabecalho = paraBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  return `${cabecalho}.${paraBase64Url(JSON.stringify(carga))}.assinatura-simulada`;
}

/** Devolve o CNPJ do token, ou null quando o token e invalido ou expirou. */
export function cnpjDoToken(token: string | null): string | null {
  if (!token) {
    return null;
  }

  const partes = token.split('.');
  if (partes.length !== 3) {
    return null;
  }

  try {
    const carga = JSON.parse(deBase64Url(partes[1])) as Partial<CargaToken>;
    if (typeof carga.sub !== 'string' || typeof carga.exp !== 'number') {
      return null;
    }
    if (carga.exp * 1000 < Date.now()) {
      return null;
    }
    return carga.sub;
  } catch {
    return null;
  }
}
