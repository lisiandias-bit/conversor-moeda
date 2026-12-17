// Netlify Function: mostra os números de uso das últimas 8 semanas.
//
// Protegida por uma chave que só a dona do app conhece: a variável METRICAS_CHAVE,
// criada em Netlify > Project configuration > Environment variables. Sem essa variável,
// a página não existe (404). Abra /api/metricas?chave=SUA_CHAVE (ou &formato=json).

import { timingSafeEqual, createHash } from 'node:crypto';
import { resumoSemanas, total, type Semana } from '../lib/metricas';
import { armazemDeMetricas } from './evento';
import type { Evento } from '../../src/lib/eventos';

const LINHAS: { evento: Evento; rotulo: string }[] = [
  { evento: 'visita', rotulo: 'Visitas (aberturas do app)' },
  { evento: 'calculo', rotulo: 'Visitas com preço calculado' },
  { evento: 'contaGlobalMaisBarata', rotulo: 'Conta global apareceu como a mais barata' },
  { evento: 'adicionarViagem', rotulo: 'Compras adicionadas à viagem' },
  { evento: 'pergunta', rotulo: 'Perguntas ao assistente' },
  { evento: 'foto', rotulo: 'Etiquetas lidas pela foto' },
  { evento: 'abaCambio', rotulo: 'Visitas que abriram Câmbio' },
  { evento: 'abaViagem', rotulo: 'Visitas que abriram Minha viagem' },
  { evento: 'instalar', rotulo: 'Toques em Instalar' }
];

const resumo = (s: string) => createHash('sha256').update(s).digest();
function chaveConfere(recebida: string, certa: string): boolean {
  return timingSafeEqual(resumo(recebida), resumo(certa));
}

function escapar(texto: string): string {
  return texto.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

export function paginaHtml(semanas: Semana[]): string {
  const cabecalho = semanas.map((s) => `<th>${escapar(s.semana)}</th>`).join('');
  const linhas = LINHAS.map(
    ({ evento, rotulo }) =>
      `<tr><th scope="row">${escapar(rotulo)}</th>${semanas.map((s) => `<td>${total(s, evento)}</td>`).join('')}</tr>`
  ).join('');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Escuta · uso por semana</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:24px;background:#111;color:#eee}table{border-collapse:collapse}
th,td{padding:8px 12px;border-bottom:1px solid #333;text-align:right;white-space:nowrap}th[scope=row]{text-align:left;font-weight:500}
thead th{color:#c9f26b}p{color:#aaa;max-width:60ch}</style></head><body>
<h1>Uso por semana</h1><p>Semana mais recente à esquerda. Contagem anônima e aproximada: sem cookies, sem IP, sem identificar ninguém. Só conta o site em produção.</p>
<div style="overflow-x:auto"><table><thead><tr><th></th>${cabecalho}</tr></thead><tbody>${linhas}</tbody></table></div></body></html>`;
}

export default async (req: Request): Promise<Response> => {
  const certa = process.env.METRICAS_CHAVE;
  if (!certa) return new Response('Not found', { status: 404 });

  const url = new URL(req.url);
  const recebida = url.searchParams.get('chave') ?? req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!chaveConfere(recebida, certa)) return new Response('Not found', { status: 404 });

  const semanas = await resumoSemanas(armazemDeMetricas());
  const semCache = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' };
  if (url.searchParams.get('formato') === 'json') {
    return new Response(JSON.stringify({ semanas }), { headers: { 'Content-Type': 'application/json; charset=utf-8', ...semCache } });
  }
  return new Response(paginaHtml(semanas), { headers: { 'Content-Type': 'text/html; charset=utf-8', ...semCache } });
};
