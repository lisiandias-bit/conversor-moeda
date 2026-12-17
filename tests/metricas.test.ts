import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import evento, { definirArmazemDeMetricasParaTestes } from '../netlify/functions/evento';
import metricas from '../netlify/functions/metricas';
import { registrarEvento, resumoSemanas, semanaISO, total } from '../netlify/lib/metricas';
import { armazemEmMemoria } from './armazem';

const pedido = (corpo: unknown) => new Request('http://local/api/evento', { method: 'POST', body: JSON.stringify(corpo) });
const producao = { deploy: { context: 'production' } } as never;

describe('semanaISO', () => {
  it('segue a semana ISO 8601, inclusive na virada do ano', () => {
    expect(semanaISO(Date.UTC(2026, 11, 17))).toBe('2026-W51');
    expect(semanaISO(Date.UTC(2027, 0, 1))).toBe('2026-W53');
    expect(semanaISO(Date.UTC(2025, 11, 29))).toBe('2026-W01');
  });
});

describe('contadores por semana', () => {
  it('soma por evento e por idioma e lê as últimas semanas', async () => {
    const armazem = armazemEmMemoria();
    const agora = Date.UTC(2026, 11, 17);
    await registrarEvento(armazem, 'visita', 'pt', agora);
    await registrarEvento(armazem, 'visita', 'en', agora);
    await registrarEvento(armazem, 'visita', 'pt', agora);
    await registrarEvento(armazem, 'calculo', 'pt', agora - 7 * 86_400_000);
    const semanas = await resumoSemanas(armazem, 8, agora);
    expect(semanas).toHaveLength(8);
    expect(semanas[0].semana).toBe('2026-W51');
    expect(semanas[0].eventos.visita).toEqual({ pt: 2, en: 1 });
    expect(total(semanas[0], 'visita')).toBe(3);
    expect(total(semanas[1], 'calculo')).toBe(1);
    expect(total(semanas[2], 'visita')).toBe(0);
  });
});

describe('função evento', () => {
  let armazem: ReturnType<typeof armazemEmMemoria>;
  beforeEach(() => {
    armazem = armazemEmMemoria();
    definirArmazemDeMetricasParaTestes(() => armazem);
  });

  it('conta um evento válido em produção, sem guardar nada além do contador', async () => {
    const r = await evento(pedido({ evento: 'pergunta', idioma: 'en' }), producao);
    expect(r.status).toBe(204);
    expect([...armazem.dados.keys()]).toEqual([`semana/${semanaISO(Date.now())}`]);
    expect(JSON.stringify([...armazem.dados.values()])).not.toMatch(/ip|cookie|user/i);
  });

  it('recusa eventos fora da lista', async () => {
    expect((await evento(pedido({ evento: 'senha' }), producao)).status).toBe(400);
    expect((await evento(new Request('http://local', { method: 'POST', body: 'x' }), producao)).status).toBe(400);
    expect(armazem.dados.size).toBe(0);
  });

  it('não conta fora de produção', async () => {
    const r = await evento(pedido({ evento: 'visita' }), { deploy: { context: 'deploy-preview' } } as never);
    expect(r.status).toBe(204);
    expect(armazem.dados.size).toBe(0);
  });
});

describe('página de métricas', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('não existe sem a chave configurada ou com chave errada', async () => {
    expect((await metricas(new Request('http://local/api/metricas?chave=x'))).status).toBe(404);
    vi.stubEnv('METRICAS_CHAVE', 'certa');
    expect((await metricas(new Request('http://local/api/metricas?chave=errada'))).status).toBe(404);
  });

  it('mostra a tabela com a chave certa', async () => {
    vi.stubEnv('METRICAS_CHAVE', 'certa');
    const armazem = armazemEmMemoria();
    definirArmazemDeMetricasParaTestes(() => armazem);
    await registrarEvento(armazem, 'visita', 'pt');
    const html = await (await metricas(new Request('http://local/api/metricas?chave=certa'))).text();
    expect(html).toContain('Visitas (aberturas do app)');
    expect(html).toContain('<td>1</td>');
    const json = await (await metricas(new Request('http://local/api/metricas?chave=certa&formato=json'))).json();
    expect(json.semanas[0].eventos.visita.pt).toBe(1);
  });
});
