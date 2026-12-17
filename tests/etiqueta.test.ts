import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { limparLeitura } from '../netlify/functions/etiqueta';
import { definirArmazemParaTestes } from '../netlify/lib/comum';
import { armazemEmMemoria } from './armazem';

const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

function pedido(corpo: unknown) {
  return new Request('http://local/api/etiqueta', { method: 'POST', body: JSON.stringify(corpo) });
}

function respostaOpenAI(leitura: unknown) {
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(leitura) } }] }));
}

describe('função etiqueta', () => {
  beforeEach(() => {
    vi.stubEnv('OPENAI_API_KEY', 'chave-de-teste');
    definirArmazemParaTestes(armazemEmMemoria);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('devolve preço, moeda e descrição lidos da foto, e quantos usos restam', async () => {
    const fetchFalso = vi.fn().mockResolvedValue(respostaOpenAI({ preco: 1200, moeda: 'jpy', descricao: 'Ramen' }));
    vi.stubGlobal('fetch', fetchFalso);
    const resposta = await handler(pedido({ imagem: FOTO, moedaAtual: 'JPY' }));
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ ok: true, preco: 1200, moeda: 'JPY', descricao: 'Ramen', restantes: 14 });

    // A imagem vai com detalhe baixo (mais barato) e com o formato JSON obrigatório.
    const enviado = JSON.parse(fetchFalso.mock.calls[0][1].body);
    expect(enviado.response_format.type).toBe('json_schema');
    expect(enviado.messages[1].content[1].image_url.detail).toBe('low');
  });

  it('recusa o que não é imagem sem chamar a OpenAI', async () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal('fetch', fetchFalso);
    const resposta = await handler(pedido({ imagem: 'https://exemplo.com/foto.jpg' }));
    expect(resposta.status).toBe(400);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  it('avisa quando não há preço legível', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respostaOpenAI({ preco: null, moeda: null, descricao: null })));
    const resposta = await handler(pedido({ imagem: FOTO }));
    expect(resposta.status).toBe(422);
    expect((await resposta.json()).erro).toMatch(/preço legível/);
  });
});

describe('limparLeitura', () => {
  it('descarta moeda desconhecida, preço inválido e corta a descrição', () => {
    expect(limparLeitura({ preco: -3, moeda: 'XYZ', descricao: 'x'.repeat(60) })).toEqual({
      preco: null,
      moeda: null,
      descricao: 'x'.repeat(40)
    });
    expect(limparLeitura(null)).toEqual({ preco: null, moeda: null, descricao: null });
  });
});
