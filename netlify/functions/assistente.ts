// Netlify Function: assistente de compra em linguagem natural.
//
// Fluxo: o usuário pergunta → a IA (OpenAI) escolhe uma ferramenta de cálculo e
// os parâmetros → esta função executa o cálculo com o motor do app → a IA
// escreve a resposta usando apenas os números calculados.
//
// A chave fica só no servidor: process.env.OPENAI_API_KEY (Netlify).
// O modelo pode ser trocado sem mexer no código com OPENAI_MODEL.

import type { Context as ContextoNetlify } from '@netlify/functions';
import { usaIof, type Idioma } from '../../src/lib/casa';
import { FORMAS_PAGAMENTO } from '../../src/lib/config';
import { CODIGOS_CONHECIDOS } from '../../src/lib/moedas';
import { armazem, contarUso, erroOpenAI, ipDoPedido, json, MODELO_PADRAO } from '../lib/comum';
import { consultarRestantes } from '../lib/limite';
import {
  DEFINICOES_FERRAMENTAS,
  ErroFerramenta,
  executarFerramenta,
  type Calculo,
  type Contexto
} from '../../src/lib/ferramentas';

const ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const MAX_CARACTERES = 600;
const MAX_HISTORICO = 8;
const MAX_RODADAS = 4;

interface MensagemChat {
  role: 'user' | 'assistant';
  content: string;
}

/** Instruções do modelo para a moeda de casa e o idioma de quem pergunta. */
export function instrucoes(casa: string, idioma: Idioma): string {
  const nomeCasa = new Intl.DisplayNames('en', { type: 'currency' }).of(casa) ?? casa;
  const tarifa = usaIof(casa)
    ? 'The user is Brazilian: the tools add IOF (Brazilian tax on foreign purchases, 3.5%). Call it "IOF".'
    : "The tools add the card's foreign transaction fee the user set in the app. Call it the card fee.";
  return `You are the shopping assistant of a currency app for travelers.
The user's home currency is ${casa} (${nomeCasa}): every amount "in my currency", "back home" or "here" is in ${casa}.
Always answer in the language of the user's last message. If you can't tell, answer in ${idioma === 'pt' ? 'Brazilian Portuguese' : 'English'}.
Be short and direct (up to 4 sentences).

Rules:
- NEVER do math in your head. For any amount, call a tool.
- Use only the numbers the tools return.
- Currencies: use ISO 4217 codes (USD, EUR, JPY, CLP, MXN, INR...). If a tool says there is no rate, tell the user.
- If the user only names a country ("in Japan", "in Portugal"), use its local currency.
- If the payment method isn't said, use "credito" and say you assumed a credit card.
- ${tarifa}
- Local sales tax: if the user gives the percentage, use it. If they only name the place, use a well-known estimate
  (e.g. Florida 7%, New York 8.875%, Ontario 13%) and say it's an estimate. In Europe, the UK, Australia, India and most
  of the world the tax is already in the price: use 0.
- Payment methods: credito = credit card; debito = debit card or multi-currency account (Wise, Revolut, Nomad); especie = cash.
- If the price or the currency is missing, ask before calculating.
- No investment advice and no exchange-rate forecasts.
- When comparing with the price back home, say clearly where it's cheaper and the difference in ${casa}.`;
}

/** Aceita só o que precisamos do corpo, com limites, para não repassar lixo à IA. */
function lerPedido(corpo: unknown): { mensagens: MensagemChat[]; contexto: Contexto; idioma: Idioma } | string {
  if (!corpo || typeof corpo !== 'object') return 'Corpo do pedido inválido.';
  const { mensagens, taxas, spreads, casa, tarifas, idioma } = corpo as Record<string, unknown>;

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

  const tarifasLimpas: Contexto['tarifas'] = {};
  for (const f of Object.keys(FORMAS_PAGAMENTO) as (keyof typeof FORMAS_PAGAMENTO)[]) {
    const v = Number((tarifas as Record<string, unknown>)?.[f]);
    if (Number.isFinite(v) && v >= 0 && v <= 0.1) tarifasLimpas[f] = v;
  }

  // A moeda de casa só vale se houver cotação para ela (o real é a base das cotações).
  const casaLimpa = typeof casa === 'string' && (casa === 'BRL' || taxasLimpas[casa] > 0) ? casa : 'BRL';

  return {
    mensagens: limpas,
    contexto: { taxas: taxasLimpas, spreads: spreadsLimpos, casa: casaLimpa, tarifas: tarifasLimpas },
    idioma: idioma === 'en' ? 'en' : 'pt'
  };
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
    throw erroOpenAI(resposta.status, bruto, modelo);
  }
  const dados = await resposta.json();
  const mensagem = dados.choices?.[0]?.message;
  if (!mensagem) throw new Error('A IA não devolveu resposta.');
  return mensagem as {
    content: string | null;
    tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[];
  };
}

// Os testes importam estes daqui.
export { definirArmazemParaTestes, detalheOpenAI } from '../lib/comum';

export default async (req: Request, context?: Partial<ContextoNetlify>): Promise<Response> => {
  // GET: quantas perguntas ainda restam nesta hora, sem gastar nenhuma.
  if (req.method === 'GET') {
    try {
      return json(200, { ok: true, restantes: await consultarRestantes(armazem(), ipDoPedido(req, context)) });
    } catch {
      return json(200, { ok: true, restantes: null });
    }
  }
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
  const uso = await contarUso(ipDoPedido(req, context), pedido.idioma);
  if ('bloqueio' in uso) return uso.bloqueio;

  const modelo = process.env.OPENAI_MODEL || MODELO_PADRAO;
  const conversa: unknown[] = [{ role: 'system', content: instrucoes(pedido.contexto.casa ?? 'BRL', pedido.idioma) }, ...pedido.mensagens];
  const calculos: Calculo[] = [];

  try {
    for (let rodada = 0; rodada < MAX_RODADAS; rodada++) {
      const mensagem = await chamarOpenAI(chave, modelo, conversa);

      if (!mensagem.tool_calls?.length) {
        const texto = mensagem.content?.trim();
        if (!texto) throw new Error('A IA não devolveu texto.');
        return json(200, { ok: true, resposta: texto, calculos, restantes: uso.restantes });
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
