// Netlify Function: assistente de compra em linguagem natural.
//
// Fluxo: o usuário pergunta → a IA (OpenAI) escolhe uma ferramenta de cálculo e
// os parâmetros → esta função executa o cálculo com o motor do app → a IA
// escreve a resposta usando apenas os números calculados.
//
// A chave fica só no servidor: process.env.OPENAI_API_KEY (Netlify).
// O modelo pode ser trocado sem mexer no código com OPENAI_MODEL.

import { getStore } from '@netlify/blobs';
import type { Context as ContextoNetlify } from '@netlify/functions';
import { FORMAS_PAGAMENTO } from '../../src/lib/config';
import { CODIGOS_CONHECIDOS } from '../../src/lib/moedas';
import { mensagemLimite, registrarPergunta, type Armazem } from '../lib/limite';
import {
  DEFINICOES_FERRAMENTAS,
  ErroFerramenta,
  executarFerramenta,
  type Calculo,
  type Contexto
} from '../../src/lib/ferramentas';

const ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const MODELO_PADRAO = 'gpt-5.4-mini';
const MAX_CARACTERES = 600;
const MAX_HISTORICO = 8;
const MAX_RODADAS = 4;

interface MensagemChat {
  role: 'user' | 'assistant';
  content: string;
}

const INSTRUCOES = `Você é o assistente de compras de um app de câmbio para viajantes brasileiros.
Responda em português do Brasil, de forma curta e direta (até 4 frases).

Regras:
- NUNCA faça contas de cabeça. Para qualquer valor em reais ou em moeda estrangeira, chame uma ferramenta.
- Use apenas os números devolvidos pelas ferramentas.
- Moedas: use o código ISO 4217 (ex.: USD, EUR, JPY, CLP, MXN). Se a ferramenta disser que não há cotação, avise o usuário.
- Se o usuário citar só o país ("no Japão", "em Portugal"), use a moeda local.
- Se a forma de pagamento não for dita, use "credito" e diga que assumiu cartão de crédito.
- Imposto local: se o usuário citar o percentual, use-o. Se citar só o lugar, use uma estimativa conhecida
  (ex.: Flórida 7%, Nova York 8,875%, Ontário 13%) e diga que é estimativa. Na Europa e no Reino Unido o VAT já vem no preço: use 0.
- Formas de pagamento: ${Object.entries(FORMAS_PAGAMENTO)
  .map(([k, v]) => `${k} = ${v.nome}`)
  .join('; ')}.
- Se faltar o preço ou a moeda, pergunte antes de calcular.
- Não dê recomendação de investimento nem previsão de cotação.
- Ao comparar com o Brasil, diga claramente onde sai mais barato e a diferença em reais.`;

function json(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

/** Aceita só o que precisamos do corpo, com limites, para não repassar lixo à IA. */
function lerPedido(corpo: unknown): { mensagens: MensagemChat[]; contexto: Contexto } | string {
  if (!corpo || typeof corpo !== 'object') return 'Corpo do pedido inválido.';
  const { mensagens, taxas, spreads } = corpo as Record<string, unknown>;

  if (!Array.isArray(mensagens) || mensagens.length === 0) return 'Envie ao menos uma mensagem.';
  const limpas: MensagemChat[] = mensagens.slice(-MAX_HISTORICO).flatMap((m) => {
    const role = (m as MensagemChat)?.role;
    const content = String((m as MensagemChat)?.content ?? '').trim().slice(0, MAX_CARACTERES);
    return (role === 'user' || role === 'assistant') && content ? [{ role, content }] : [];
  });
  if (limpas.at(-1)?.role !== 'user') return 'A última mensagem precisa ser do usuário.';

  const taxasLimpas: Contexto['taxas'] = {};
  for (const c of CODIGOS_CONHECIDOS) {
    const v = Number((taxas as Record<string, unknown>)?.[c]);
    if (Number.isFinite(v) && v > 0) taxasLimpas[c] = v;
  }
  if (Object.keys(taxasLimpas).length === 0) return 'Faltam as cotações.';

  const spreadsLimpos: Contexto['spreads'] = {};
  for (const f of Object.keys(FORMAS_PAGAMENTO) as (keyof typeof FORMAS_PAGAMENTO)[]) {
    const v = Number((spreads as Record<string, unknown>)?.[f]);
    if (Number.isFinite(v) && v >= 0 && v <= 0.2) spreadsLimpos[f] = v;
  }

  return { mensagens: limpas, contexto: { taxas: taxasLimpas, spreads: spreadsLimpos } };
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

async function chamarOpenAI(chave: string, modelo: string, mensagens: unknown[]) {
  const resposta = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chave}` },
    body: JSON.stringify({ model: modelo, messages: mensagens, tools: DEFINICOES_FERRAMENTAS })
  });
  if (!resposta.ok) {
    const bruto = await resposta.text();
    console.error('OpenAI HTTP', resposta.status, bruto);
    // Mensagens que ajudam a resolver sem precisar abrir os logs.
    const motivo: Record<number, string> = {
      401: 'a chave OPENAI_API_KEY foi recusada',
      404: `o modelo "${modelo}" não está disponível nesta conta; ajuste OPENAI_MODEL`,
      429: 'limite de uso ou créditos da conta OpenAI esgotados'
    };
    throw new Error(
      `A IA recusou o pedido (HTTP ${resposta.status}${motivo[resposta.status] ? `: ${motivo[resposta.status]}` : ''}).` +
        detalheOpenAI(bruto)
    );
  }
  const dados = await resposta.json();
  const mensagem = dados.choices?.[0]?.message;
  if (!mensagem) throw new Error('A IA não devolveu resposta.');
  return mensagem as {
    content: string | null;
    tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[];
  };
}

/** Armazém dos contadores de uso. Trocável nos testes. */
let obterArmazem: () => Armazem = () => getStore('limite-assistente') as unknown as Armazem;
export function definirArmazemParaTestes(fabrica: () => Armazem): void {
  obterArmazem = fabrica;
}

export default async (req: Request, context?: Partial<ContextoNetlify>): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { ok: false, erro: 'Método não permitido. Use POST.' });

  // trim(): um espaço ou quebra de linha colado junto com a chave faz a OpenAI responder 401.
  const chave = process.env.OPENAI_API_KEY?.trim();
  if (!chave) {
    console.error('OPENAI_API_KEY ausente no ambiente da função.');
    return json(500, { ok: false, erro: 'O assistente não está configurado (falta OPENAI_API_KEY).' });
  }

  const pedido = lerPedido(await req.json().catch(() => null));
  if (typeof pedido === 'string') return json(400, { ok: false, erro: pedido });

  // Limite de uso: conta só pedidos válidos, antes de gastar créditos na OpenAI.
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || 'desconhecido';
  try {
    const limite = await registrarPergunta(obterArmazem(), ip);
    if (!limite.ok) {
      return new Response(JSON.stringify({ ok: false, erro: mensagemLimite(limite) }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Retry-After': String(limite.tentarEmSegundos)
        }
      });
    }
  } catch (falha) {
    // Se o armazém falhar, o assistente segue funcionando (o saldo pré-pago da OpenAI é o teto final).
    console.error('Limite de uso indisponível:', falha);
  }

  const modelo = process.env.OPENAI_MODEL || MODELO_PADRAO;
  const conversa: unknown[] = [{ role: 'system', content: INSTRUCOES }, ...pedido.mensagens];
  const calculos: Calculo[] = [];

  try {
    for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
      const mensagem = await chamarOpenAI(chave, modelo, conversa);

      if (!mensagem.tool_calls?.length) {
        const texto = mensagem.content?.trim();
        if (!texto) throw new Error('A IA não devolveu texto.');
        return json(200, { ok: true, resposta: texto, calculos });
      }

      conversa.push({ role: 'assistant', content: mensagem.content, tool_calls: mensagem.tool_calls });
      for (const chamada of mensagem.tool_calls) {
        let conteudo: string;
        try {
          const args = JSON.parse(chamada.function.arguments || '{}');
          const calculo = executarFerramenta(chamada.function.name, args, pedido.contexto);
          calculos.push(calculo);
          conteudo = JSON.stringify(calculo);
        } catch (falha) {
          // Erros de parâmetro voltam para a IA, que pode corrigir ou perguntar ao usuário.
          const motivo = falha instanceof ErroFerramenta ? falha.message : 'Parâmetros inválidos.';
          conteudo = JSON.stringify({ erro: motivo });
        }
        conversa.push({ role: 'tool', tool_call_id: chamada.id, content: conteudo });
      }
    }
    throw new Error('A IA não concluiu a resposta.');
  } catch (falha) {
    console.error('Falha no assistente:', falha);
    const motivo = falha instanceof Error ? falha.message : 'Erro desconhecido.';
    return json(502, { ok: false, erro: motivo });
  }
};
