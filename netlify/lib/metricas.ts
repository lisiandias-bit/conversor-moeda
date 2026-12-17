// Medição de uso anônima: só contadores por semana, sem cookies, sem IP, sem identificador.
// Cada semana (ISO 8601, ex.: 2026-W51) é um registro no Netlify Blobs com quantas vezes
// cada evento aconteceu, separado por idioma da página. Contagem aproximada (sem transação).

import type { Armazem } from './limite';
import { EVENTOS, type Evento } from '../../src/lib/eventos';

export type Idioma = 'pt' | 'en';
export type Semana = { semana: string; eventos: Partial<Record<Evento, Record<Idioma, number>>> };

/** Semana ISO 8601 da data, ex.: "2026-W51". */
export function semanaISO(agora: number): string {
  const d = new Date(agora);
  const data = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const diaSemana = data.getUTCDay() || 7; // segunda = 1 ... domingo = 7
  data.setUTCDate(data.getUTCDate() + 4 - diaSemana); // a quinta-feira decide o ano da semana
  const inicioAno = Date.UTC(data.getUTCFullYear(), 0, 1);
  const numero = Math.ceil(((data.getTime() - inicioAno) / 86_400_000 + 1) / 7);
  return `${data.getUTCFullYear()}-W${String(numero).padStart(2, '0')}`;
}

function lerSemana(semana: string, bruto: unknown): Semana {
  const eventos = (bruto as Partial<Semana> | null)?.eventos;
  return { semana, eventos: eventos && typeof eventos === 'object' ? { ...eventos } : {} };
}

export async function registrarEvento(armazem: Armazem, evento: Evento, idioma: Idioma, agora = Date.now()): Promise<void> {
  const semana = semanaISO(agora);
  const atual = lerSemana(semana, await armazem.get(`semana/${semana}`, { type: 'json' }));
  const porIdioma = { pt: 0, en: 0, ...atual.eventos[evento] };
  porIdioma[idioma] += 1;
  atual.eventos[evento] = porIdioma;
  await armazem.setJSON(`semana/${semana}`, atual);
}

/** As últimas `quantas` semanas, da mais recente para a mais antiga. */
export async function resumoSemanas(armazem: Armazem, quantas = 8, agora = Date.now()): Promise<Semana[]> {
  const semanas: string[] = [];
  for (let i = 0; i < quantas; i++) {
    const s = semanaISO(agora - i * 7 * 86_400_000);
    if (!semanas.includes(s)) semanas.push(s);
  }
  return Promise.all(semanas.map(async (s) => lerSemana(s, await armazem.get(`semana/${s}`, { type: 'json' }))));
}

export function total(semana: Semana, evento: Evento): number {
  const c = semana.eventos[evento];
  return c ? (c.pt ?? 0) + (c.en ?? 0) : 0;
}

export { EVENTOS };
