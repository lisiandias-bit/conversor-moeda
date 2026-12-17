import { CODIGOS_CONHECIDOS } from '../../src/lib/moedas';

// Netlify Function: devolve a cotação comercial de várias moedas em reais.
//
// Usa o endpoint /live da API exchangerate.host (APILayer). A chave fica só no
// servidor, em process.env.EXCHANGERATE_KEY (Netlify > Site configuration >
// Environment variables).
//
// O plano Free permite 100 chamadas por mês e a fonte só atualiza 1 vez por dia.
// Por isso uma única chamada traz todas as moedas e o resultado fica em cache por
// 12 horas na CDN da Netlify (e na memória da função): no máximo ~60 chamadas/mês.

const ENDPOINT = 'https://api.exchangerate.host/live';
// Todas as moedas do catálogo do app. A API devolve todas numa chamada só,
// então ter 160 moedas não gasta mais requisições do plano.
const CACHE_SEGUNDOS = 12 * 60 * 60;

interface Cotacoes {
  ok: true;
  /** Quantos reais vale 1 unidade de cada moeda. */
  taxas: Record<string, number>;
  /** Momento da cotação na fonte (ISO 8601). */
  atualizadoEm: string;
}

let cache: { dados: Cotacoes; expira: number } | null = null;

function json(status: number, corpo: unknown, cacheavel = false): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheavel ? 'public, max-age=1800' : 'no-store',
      // Cache compartilhado na CDN da Netlify: todos os usuários reaproveitam a mesma resposta.
      ...(cacheavel && { 'Netlify-CDN-Cache-Control': `public, s-maxage=${CACHE_SEGUNDOS}, stale-while-revalidate=86400` })
    }
  });
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== 'GET') {
    return json(405, { ok: false, erro: 'Método não permitido. Use GET.' });
  }

  if (cache && cache.expira > Date.now()) {
    return json(200, cache.dados, true);
  }

  const chave = process.env.EXCHANGERATE_KEY?.trim();
  if (!chave) {
    // Causa mais comum: a variável foi criada depois do último deploy, ou sem o escopo "Functions".
    console.error('EXCHANGERATE_KEY ausente no ambiente da função.');
    return json(500, {
      ok: false,
      erro: 'A chave EXCHANGERATE_KEY não chegou à função. Confira o escopo "Functions" da variável na Netlify e faça um novo deploy.'
    });
  }

  // O plano gratuito só aceita USD como base; as outras moedas são cruzadas via USD.
  // Sem o parâmetro "currencies", a API devolve todas as moedas que conhece.
  const parametros = new URLSearchParams({ access_key: chave });

  try {
    const resposta = await fetch(`${ENDPOINT}?${parametros}`);
    if (!resposta.ok) {
      console.error('exchangerate.host HTTP', resposta.status, await resposta.text());
      return json(502, { ok: false, erro: `A API de câmbio recusou o pedido (HTTP ${resposta.status}).` });
    }

    const dados = await resposta.json();
    if (dados.success === false || !dados.quotes) {
      console.error('exchangerate.host erro', dados.error);
      return json(502, { ok: false, erro: dados.error?.info ?? 'A API de câmbio devolveu um erro.' });
    }

    const usdBrl = Number(dados.quotes.USDBRL);
    if (!Number.isFinite(usdBrl) || usdBrl <= 0) {
      return json(502, { ok: false, erro: 'A API de câmbio não devolveu a cotação do real.' });
    }

    const taxas: Record<string, number> = {};
    for (const moeda of CODIGOS_CONHECIDOS) {
      const usdMoeda = moeda === 'USD' ? 1 : Number(dados.quotes[`USD${moeda}`]);
      if (Number.isFinite(usdMoeda) && usdMoeda > 0) {
        taxas[moeda] = usdBrl / usdMoeda;
      }
    }

    const atualizadoEm = Number.isFinite(dados.timestamp)
      ? new Date(dados.timestamp * 1000).toISOString()
      : new Date().toISOString();

    const resultado: Cotacoes = { ok: true, taxas, atualizadoEm };
    cache = { dados: resultado, expira: Date.now() + CACHE_SEGUNDOS * 1000 };
    return json(200, resultado, true);
  } catch (falha) {
    console.error('Falha ao contactar o exchangerate.host:', falha);
    return json(502, { ok: false, erro: 'Não foi possível contactar a API de câmbio.' });
  }
};
