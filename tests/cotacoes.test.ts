import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Resposta real do endpoint /live no plano Free (17/12/2026), sem a chave.
const RESPOSTA_LIVE = {
  success: true,
  terms: 'https://currencylayer.com/terms',
  privacy: 'https://currencylayer.com/privacy',
  timestamp: 1797526819,
  source: 'USD',
  quotes: { USDBRL: 5.755956, USDEUR: 0.93482, USDGBP: 0.78261, USDARS: 1618.912805, USDCAD: 1.44645, USDJPY: 155.2, USDXAU: 0.00024, USDBTC: 0.0000105 }
};

// A função guarda cache em memória: reimportamos o módulo a cada teste.
async function carregarFuncao() {
  vi.resetModules();
  return (await import('../netlify/functions/cotacoes')).default;
}

describe('função cotacoes', () => {
  beforeEach(() => {
    vi.stubEnv('EXCHANGERATE_KEY', 'chave-de-teste');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('converte a resposta do /live em reais por unidade de cada moeda', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(new Response(JSON.stringify(RESPOSTA_LIVE)));
    vi.stubGlobal('fetch', fetchFalso);
    const handler = await carregarFuncao();

    const resposta = await handler(new Request('http://local/api/cotacoes'));
    const corpo = await resposta.json();

    expect(resposta.status).toBe(200);
    expect(corpo.ok).toBe(true);
    expect(corpo.taxas.USD).toBeCloseTo(5.755956, 6);
    expect(corpo.taxas.EUR).toBeCloseTo(6.1573, 4);
    expect(corpo.taxas.GBP).toBeCloseTo(7.3548, 4);
    expect(corpo.taxas.ARS).toBeCloseTo(0.003555, 6);
    expect(corpo.taxas.CAD).toBeCloseTo(3.9794, 4);
    expect(corpo.atualizadoEm).toBe(new Date(1797526819 * 1000).toISOString());

    // Usa o endpoint permitido no plano Free, com USD como base (sem o parâmetro source).
    const url = new URL(fetchFalso.mock.calls[0][0]);
    expect(url.pathname).toBe('/live');
    expect(url.searchParams.has('source')).toBe(false);
    // Uma chamada só, sem filtrar moedas: a API devolve todas.
    expect(url.searchParams.has('currencies')).toBe(false);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('inclui outras moedas do catálogo e ignora ouro e cripto', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(RESPOSTA_LIVE))));
    const handler = await carregarFuncao();
    const corpo = await (await handler(new Request('http://local/api/cotacoes'))).json();
    expect(corpo.taxas.JPY).toBeCloseTo(5.755956 / 155.2, 6);
    expect(corpo.taxas.XAU).toBeUndefined();
    expect(corpo.taxas.BTC).toBeUndefined();
    expect(corpo.taxas.BRL).toBe(1); // o real é a base: vale 1
  });

  it('a segunda chamada usa o cache, sem gastar outra requisição', async () => {
    const fetchFalso = vi.fn().mockImplementation(async () => new Response(JSON.stringify(RESPOSTA_LIVE)));
    vi.stubGlobal('fetch', fetchFalso);
    const handler = await carregarFuncao();

    await handler(new Request('http://local/api/cotacoes'));
    await handler(new Request('http://local/api/cotacoes'));
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it('explica o problema quando a chave não chega à função', async () => {
    vi.stubEnv('EXCHANGERATE_KEY', '');
    const handler = await carregarFuncao();
    const corpo = await (await handler(new Request('http://local/api/cotacoes'))).json();
    expect(corpo.ok).toBe(false);
    expect(corpo.erro).toContain('Functions');
  });

  it('repassa o erro da API (ex.: cota mensal esgotada)', async () => {
    const erroApi = { success: false, error: { code: 104, info: 'Your monthly usage limit has been reached.' } };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(erroApi))));
    const handler = await carregarFuncao();
    const resposta = await handler(new Request('http://local/api/cotacoes'));
    expect(resposta.status).toBe(502);
    expect((await resposta.json()).erro).toContain('monthly usage limit');
  });
});
