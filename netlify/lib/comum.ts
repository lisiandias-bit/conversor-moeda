// Peças compartilhadas pelas funções que usam a OpenAI (assistente e leitura de etiqueta).

import { getStore } from '@netlify/blobs';
import type { Context as ContextoNetlify } from '@netlify/functions';
import { mensagemLimite, registrarPergunta, type Armazem } from './limite';

export const MODELO_PADRAO = 'gpt-5.4-mini';

export function json(status: number, corpo: unknown, extras: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extras }
  });
}

/**
 * Extrai a explicação do erro da OpenAI (ex.: "Incorrect API key provided",
 * "Missing scopes: model.request") para mostrar ao usuário. Qualquer trecho que
 * pareça uma chave é apagado antes, para nunca expor segredos.
 */
export function detalheOpenAI(bruto: string): string {
  let mensagem = '';
  let codigo = '';
  try {
    const erro = JSON.parse(bruto)?.error;
    mensagem = String(erro?.message ?? '');
    codigo = String(erro?.code ?? erro?.type ?? '');
  } catch {
    return '';
  }
  const limpa = mensagem
    .replace(/sk-[A-Za-z0-9_\-*]+/g, '[chave oculta]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
  if (!limpa && !codigo) return '';
  return ` Detalhe da OpenAI${codigo && codigo !== 'null' ? ` (${codigo})` : ''}: ${limpa}`;
}

/** Erro HTTP da OpenAI com uma frase que ajuda a resolver sem abrir os logs. */
export function erroOpenAI(status: number, bruto: string, modelo: string): Error {
  const motivo: Record<number, string> = {
    401: 'a chave OPENAI_API_KEY foi recusada',
    404: `o modelo "${modelo}" não está disponível nesta conta; ajuste OPENAI_MODEL`,
    429: 'limite de uso ou créditos da conta OpenAI esgotados'
  };
  return new Error(
    `A IA recusou o pedido (HTTP ${status}${motivo[status] ? `: ${motivo[status]}` : ''}).` + detalheOpenAI(bruto)
  );
}

/** Armazém dos contadores de uso. Trocável nos testes. */
let fabricaArmazem: () => Armazem = () => getStore('limite-assistente') as unknown as Armazem;
export function definirArmazemParaTestes(fabrica: () => Armazem): void {
  fabricaArmazem = fabrica;
}
export function armazem(): Armazem {
  return fabricaArmazem();
}

export function ipDoPedido(req: Request, context?: Partial<ContextoNetlify>): string {
  return context?.ip || req.headers.get('x-nf-client-connection-ip') || 'desconhecido';
}

/**
 * Conta mais um uso da IA. Devolve a resposta 429 pronta quando passou do limite,
 * ou quantos usos ainda restam (null se o armazém falhar: aí o uso segue liberado,
 * porque o saldo pré-pago da OpenAI é o teto final).
 */
export async function contarUso(ip: string, idioma: 'pt' | 'en' = 'pt'): Promise<{ bloqueio: Response } | { restantes: number | null }> {
  try {
    const limite = await registrarPergunta(armazem(), ip);
    if (!limite.ok) {
      return {
        bloqueio: json(429, { ok: false, erro: mensagemLimite(limite, idioma), restantes: 0 }, { 'Retry-After': String(limite.tentarEmSegundos) })
      };
    }
    return { restantes: limite.restantes };
  } catch (falha) {
    console.error('Limite de uso indisponível:', falha);
    return { restantes: null };
  }
}
