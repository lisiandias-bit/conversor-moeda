// Netlify Function: conta um evento de uso (ver src/lib/eventos.ts).
// Anônimo: não lê nem guarda IP, cookie ou qualquer identificador; só soma +1 na semana.
// Fora de produção (pré-visualizações, testes) responde sem contar, para não sujar os números.

import { getStore } from '@netlify/blobs';
import type { Context as ContextoNetlify } from '@netlify/functions';
import type { Armazem } from '../lib/limite';
import { registrarEvento } from '../lib/metricas';
import { eventoValido } from '../../src/lib/eventos';

let fabricaArmazem: () => Armazem = () => getStore('metricas') as unknown as Armazem;
export function definirArmazemDeMetricasParaTestes(fabrica: () => Armazem): void {
  fabricaArmazem = fabrica;
}
export function armazemDeMetricas(): Armazem {
  return fabricaArmazem();
}

const vazio = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export default async (req: Request, context?: Partial<ContextoNetlify>): Promise<Response> => {
  if (req.method !== 'POST') return vazio(405);

  let corpo: { evento?: unknown; idioma?: unknown };
  try {
    // sendBeacon manda como texto; aceita qualquer tipo de conteúdo desde que seja JSON.
    corpo = JSON.parse((await req.text()).slice(0, 200));
  } catch {
    return vazio(400);
  }
  if (!eventoValido(corpo.evento)) return vazio(400);
  const idioma = corpo.idioma === 'en' ? 'en' : 'pt';

  const ambiente = context?.deploy?.context;
  if (ambiente && ambiente !== 'production') return vazio(204);

  try {
    await registrarEvento(armazemDeMetricas(), corpo.evento, idioma);
  } catch (falha) {
    console.error('Medição indisponível:', falha);
  }
  return vazio(204);
};
