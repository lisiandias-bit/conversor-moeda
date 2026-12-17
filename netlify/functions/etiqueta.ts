// Netlify Function: lê o preço e a moeda de uma foto de etiqueta.
//
// A IA só LÊ (preço, moeda, descrição); quem calcula o custo real continua sendo o app.
// Usa o mesmo limite de uso do assistente, para proteger os créditos da OpenAI.

import type { Context as ContextoNetlify } from '@netlify/functions';
import { moedaConhecida } from '../../src/lib/moedas';
import { contarUso, erroOpenAI, ipDoPedido, json, MODELO_PADRAO } from '../lib/comum';

const ENDPOINT = 'https://api.openai.com/v1/chat/completions';
/** ~1,5 MB de imagem em base64: o app já reduz a foto antes de enviar. */
const MAX_IMAGEM = 2_000_000;

export interface LeituraEtiqueta {
  preco: number | null;
  moeda: string | null;
  descricao: string | null;
}

const INSTRUCOES = `Você lê fotos de etiquetas de preço, cardápios e vitrines para um app de câmbio.
Devolva só o que estiver escrito na imagem:
- preco: o preço principal do produto, como número (use ponto como separador decimal). Se houver preço promocional, use o promocional.
- moeda: código ISO 4217. Deduza pelo símbolo e pelo contexto (idioma, país). Se só houver "$" e nada indicar o país, use a moeda sugerida pelo usuário quando ela usar "$"; senão USD.
- descricao: o nome curto do produto (até 40 caracteres), no idioma pedido pelo usuário, ou null.
Se não houver preço legível, devolva preco null. Nunca invente valores.`;

const FORMATO = {
  type: 'json_schema',
  json_schema: {
    name: 'leitura_etiqueta',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['preco', 'moeda', 'descricao'],
      properties: {
        preco: { type: ['number', 'null'] },
        moeda: { type: ['string', 'null'] },
        descricao: { type: ['string', 'null'] }
      }
    }
  }
};

/** Confere o que a IA devolveu antes de mandar ao app. */
export function limparLeitura(bruto: unknown): LeituraEtiqueta {
  const l = (bruto ?? {}) as Record<string, unknown>;
  const preco = typeof l.preco === 'number' && Number.isFinite(l.preco) && l.preco > 0 && l.preco < 1e9 ? l.preco : null;
  const codigo = typeof l.moeda === 'string' ? l.moeda.trim().toUpperCase() : '';
  const descricao = typeof l.descricao === 'string' && l.descricao.trim() ? l.descricao.trim().slice(0, 40) : null;
  return { preco, moeda: moedaConhecida(codigo) ? codigo : null, descricao };
}

export default async (req: Request, context?: Partial<ContextoNetlify>): Promise<Response> => {
  if (req.method !== 'POST') return json(405, { ok: false, erro: 'Método não permitido. Use POST.' });

  const chave = process.env.OPENAI_API_KEY?.trim();
  if (!chave) return json(500, { ok: false, erro: 'A leitura de fotos não está configurada (falta OPENAI_API_KEY).' });

  const corpo = (await req.json().catch(() => null)) as { imagem?: unknown; moedaAtual?: unknown; idioma?: unknown } | null;
  const ingles = corpo?.idioma === 'en';
  const imagem = typeof corpo?.imagem === 'string' ? corpo.imagem : '';
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(imagem)) {
    return json(400, { ok: false, erro: ingles ? 'Send a JPEG, PNG or WebP photo.' : 'Envie uma foto em JPEG, PNG ou WebP.' });
  }
  if (imagem.length > MAX_IMAGEM) return json(413, { ok: false, erro: ingles ? 'The photo is too large. Try again.' : 'A foto é grande demais. Tente de novo.' });
  const moedaAtual = typeof corpo?.moedaAtual === 'string' && moedaConhecida(corpo.moedaAtual) ? corpo.moedaAtual : 'USD';

  const uso = await contarUso(ipDoPedido(req, context), ingles ? 'en' : 'pt');
  if ('bloqueio' in uso) return uso.bloqueio;

  const modelo = process.env.OPENAI_MODEL || MODELO_PADRAO;
  try {
    const resposta = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${chave}` },
      body: JSON.stringify({
        model: modelo,
        response_format: FORMATO,
        messages: [
          { role: 'system', content: INSTRUCOES },
          {
            role: 'user',
            content: [
              { type: 'text', text: `Moeda sugerida pelo usuário: ${moedaAtual}. Idioma da descrição: ${ingles ? 'inglês' : 'português'}.` },
              // "low": a etiqueta não precisa de alta resolução, e custa bem menos.
              { type: 'image_url', image_url: { url: imagem, detail: 'low' } }
            ]
          }
        ]
      })
    });
    if (!resposta.ok) {
      const bruto = await resposta.text();
      console.error('OpenAI HTTP', resposta.status, bruto);
      throw erroOpenAI(resposta.status, bruto, modelo);
    }
    const dados = await resposta.json();
    const texto = dados.choices?.[0]?.message?.content;
    const leitura = limparLeitura(JSON.parse(texto ?? 'null'));
    if (leitura.preco === null) {
      const erro = ingles
        ? "Couldn't find a readable price in the photo. Try getting closer to the tag."
        : 'Não encontrei um preço legível na foto. Tente chegar mais perto da etiqueta.';
      return json(422, { ok: false, erro, restantes: uso.restantes });
    }
    return json(200, { ok: true, ...leitura, restantes: uso.restantes });
  } catch (falha) {
    console.error('Falha na leitura da etiqueta:', falha);
    return json(502, { ok: false, erro: falha instanceof Error ? falha.message : 'Não foi possível ler a foto.' });
  }
};
