// Limite de uso do assistente, para proteger os créditos da OpenAI.
//
// Duas travas:
// - por visitante: no máximo POR_VISITANTE perguntas por hora (identificado pelo IP,
//   guardado só como hash, nunca o IP em si);
// - geral: no máximo POR_DIA perguntas por dia somando todos os visitantes.
//
// Os contadores ficam no Netlify Blobs. Contagem aproximada (sem transação),
// suficiente para conter abuso; não é cobrança exata.

import { createHash } from 'node:crypto';

export const POR_VISITANTE = 15;
export const JANELA_VISITANTE_MS = 60 * 60 * 1000;
export const POR_DIA = 300;

/** O mínimo do Netlify Blobs que usamos; nos testes, um Map faz o papel. */
export interface Armazem {
  get(chave: string, opcoes: { type: 'json' }): Promise<unknown>;
  setJSON(chave: string, valor: unknown): Promise<unknown>;
}

interface Contador {
  inicio: number;
  n: number;
}

export type Resultado =
  | { ok: true; /** Perguntas que ainda cabem nesta hora (já descontada esta). */ restantes: number }
  | { ok: false; motivo: 'visitante' | 'dia'; tentarEmSegundos: number };

function lerContador(valor: unknown): Contador | null {
  const c = valor as Partial<Contador> | null;
  return c && typeof c.inicio === 'number' && typeof c.n === 'number' ? { inicio: c.inicio, n: c.n } : null;
}

function inicioDoDiaUTC(agora: number): number {
  const d = new Date(agora);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function hashVisitante(ip: string): string {
  return createHash('sha256').update(`escuta:${ip}`).digest('hex').slice(0, 32);
}

async function lerContadores(armazem: Armazem, ip: string, agora: number) {
  const chaveVisitante = `visitante/${hashVisitante(ip)}`;
  const hoje = inicioDoDiaUTC(agora);

  const [brutoVisitante, brutoDia] = await Promise.all([
    armazem.get(chaveVisitante, { type: 'json' }),
    armazem.get('dia', { type: 'json' })
  ]);

  let visitante = lerContador(brutoVisitante);
  if (!visitante || agora - visitante.inicio >= JANELA_VISITANTE_MS) visitante = { inicio: agora, n: 0 };

  let dia = lerContador(brutoDia);
  if (!dia || dia.inicio !== hoje) dia = { inicio: hoje, n: 0 };

  return { chaveVisitante, hoje, visitante, dia };
}

/** Quantas perguntas o visitante ainda pode fazer agora, sem contar nenhuma. */
export async function consultarRestantes(armazem: Armazem, ip: string, agora = Date.now()): Promise<number> {
  const { visitante, dia } = await lerContadores(armazem, ip, agora);
  return Math.max(0, Math.min(POR_VISITANTE - visitante.n, POR_DIA - dia.n));
}

/** Confere e, se couber, conta mais uma pergunta. */
export async function registrarPergunta(armazem: Armazem, ip: string, agora = Date.now()): Promise<Resultado> {
  const { chaveVisitante, hoje, visitante, dia } = await lerContadores(armazem, ip, agora);

  if (visitante.n >= POR_VISITANTE) {
    const segundos = Math.ceil((visitante.inicio + JANELA_VISITANTE_MS - agora) / 1000);
    return { ok: false, motivo: 'visitante', tentarEmSegundos: Math.max(segundos, 1) };
  }
  if (dia.n >= POR_DIA) {
    const segundos = Math.ceil((hoje + 24 * 60 * 60 * 1000 - agora) / 1000);
    return { ok: false, motivo: 'dia', tentarEmSegundos: Math.max(segundos, 1) };
  }

  await Promise.all([
    armazem.setJSON(chaveVisitante, { inicio: visitante.inicio, n: visitante.n + 1 }),
    armazem.setJSON('dia', { inicio: dia.inicio, n: dia.n + 1 })
  ]);
  return { ok: true, restantes: Math.min(POR_VISITANTE - visitante.n - 1, POR_DIA - dia.n - 1) };
}

export function mensagemLimite(r: Extract<Resultado, { ok: false }>, idioma: 'pt' | 'en' = 'pt'): string {
  const minutos = Math.max(1, Math.ceil(r.tentarEmSegundos / 60));
  if (idioma === 'en') {
    return r.motivo === 'visitante'
      ? `You've used the ${POR_VISITANTE} questions for this hour (the assistant and photo reading share the same limit). Try again in ${minutos} min. The calculators still work.`
      : 'The assistant reached today’s question limit. Come back tomorrow. The calculators still work.';
  }
  if (r.motivo === 'visitante') {
    return `Você usou as ${POR_VISITANTE} perguntas desta hora (o assistente e a leitura de fotos dividem o mesmo limite). Tente de novo em ${minutos} min. As calculadoras continuam funcionando.`;
  }
  return 'O assistente atingiu o limite de perguntas de hoje. Volte amanhã. As calculadoras continuam funcionando.';
}
