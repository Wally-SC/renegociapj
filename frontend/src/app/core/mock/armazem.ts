/**
 * Armazenamento do backend simulado.
 *
 * Faz o papel do DynamoDB da Etapa 3: guarda simulacoes com TTL de 30
 * minutos, acordos e as chaves de idempotencia com TTL de 24 horas.
 * Usa sessionStorage para a jornada sobreviver a um F5.
 */
import type { Acordo, Simulacao } from '../modelos';

const CHAVE_SIMULACOES = 'renegociapj.mock.simulacoes';
const CHAVE_ACORDOS = 'renegociapj.mock.acordos';
const CHAVE_IDEMPOTENCIA = 'renegociapj.mock.idempotencia';

export const TTL_SIMULACAO_MS = 30 * 60 * 1000;
export const TTL_IDEMPOTENCIA_MS = 24 * 60 * 60 * 1000;

interface RegistroIdempotencia {
  readonly acordoId: string;
  readonly expiraEm: number;
}

function ler<T>(chave: string, padrao: T): T {
  try {
    const bruto = sessionStorage.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T) : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: unknown): void {
  try {
    sessionStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sessionStorage indisponivel: o mock segue sem persistir entre recargas. */
  }
}

export function salvarSimulacao(simulacao: Simulacao): void {
  const todas = ler<Record<string, Simulacao>>(CHAVE_SIMULACOES, {});
  todas[simulacao.simulacaoId] = simulacao;
  gravar(CHAVE_SIMULACOES, todas);
}

export function buscarSimulacao(simulacaoId: string): Simulacao | null {
  return ler<Record<string, Simulacao>>(CHAVE_SIMULACOES, {})[simulacaoId] ?? null;
}

export function listarAcordos(): Acordo[] {
  return ler<Acordo[]>(CHAVE_ACORDOS, []);
}

export function salvarAcordo(acordo: Acordo): void {
  gravar(CHAVE_ACORDOS, [acordo, ...listarAcordos()]);
}

export function acordoDaDivida(dividaId: string): Acordo | null {
  return listarAcordos().find((acordo) => acordo.dividaId === dividaId) ?? null;
}

export function acordoPorId(acordoId: string): Acordo | null {
  return listarAcordos().find((acordo) => acordo.acordoId === acordoId) ?? null;
}

/** Devolve o acordoId ja registrado para a chave, respeitando o TTL de 24 h. */
export function acordoDaChave(chave: string): string | null {
  const registros = ler<Record<string, RegistroIdempotencia>>(CHAVE_IDEMPOTENCIA, {});
  const registro = registros[chave];

  if (!registro || registro.expiraEm < Date.now()) {
    return null;
  }
  return registro.acordoId;
}

export function registrarChave(chave: string, acordoId: string): void {
  const registros = ler<Record<string, RegistroIdempotencia>>(CHAVE_IDEMPOTENCIA, {});
  registros[chave] = { acordoId, expiraEm: Date.now() + TTL_IDEMPOTENCIA_MS };
  gravar(CHAVE_IDEMPOTENCIA, registros);
}

/** Usado pelos testes e pelo botao de recomecar do showcase. */
export function limparTudo(): void {
  [CHAVE_SIMULACOES, CHAVE_ACORDOS, CHAVE_IDEMPOTENCIA].forEach((chave) => {
    try {
      sessionStorage.removeItem(chave);
    } catch {
      /* nada a fazer */
    }
  });
}
