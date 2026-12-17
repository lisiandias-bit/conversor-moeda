import { describe, expect, it } from 'vitest';
import {
  JANELA_VISITANTE_MS,
  POR_DIA,
  POR_VISITANTE,
  hashVisitante,
  mensagemLimite,
  registrarPergunta,
} from '../netlify/lib/limite';
import { armazemEmMemoria } from './armazem';

const AGORA = Date.UTC(2026, 11, 17, 15, 0, 0);

describe('limite de uso do assistente', () => {
  it(`libera até ${POR_VISITANTE} perguntas por hora para o mesmo visitante`, async () => {
    const armazem = armazemEmMemoria();
    for (let i = 0; i < POR_VISITANTE; i++) {
      expect((await registrarPergunta(armazem, '1.2.3.4', AGORA + i)).ok).toBe(true);
    }
    const bloqueado = await registrarPergunta(armazem, '1.2.3.4', AGORA + 1000);
    expect(bloqueado).toMatchObject({ ok: false, motivo: 'visitante' });
    if (!bloqueado.ok) expect(mensagemLimite(bloqueado)).toMatch(/Tente de novo em 60 min/);

    // Outro visitante não é afetado.
    expect((await registrarPergunta(armazem, '5.6.7.8', AGORA + 1000)).ok).toBe(true);
  });

  it('libera de novo quando a janela de uma hora passa', async () => {
    const armazem = armazemEmMemoria();
    for (let i = 0; i < POR_VISITANTE; i++) await registrarPergunta(armazem, '1.2.3.4', AGORA);
    expect((await registrarPergunta(armazem, '1.2.3.4', AGORA + JANELA_VISITANTE_MS)).ok).toBe(true);
  });

  it(`trava todos depois de ${POR_DIA} perguntas no dia e zera no dia seguinte`, async () => {
    const armazem = armazemEmMemoria();
    armazem.dados.set('dia', { inicio: Date.UTC(2026, 11, 17), n: POR_DIA });
    expect(await registrarPergunta(armazem, '9.9.9.9', AGORA)).toMatchObject({ ok: false, motivo: 'dia' });
    expect((await registrarPergunta(armazem, '9.9.9.9', Date.UTC(2026, 11, 18, 0, 0, 1))).ok).toBe(true);
  });

  it('não guarda o IP em texto', async () => {
    const armazem = armazemEmMemoria();
    await registrarPergunta(armazem, '1.2.3.4', AGORA);
    const chaves = [...armazem.dados.keys()];
    expect(chaves.some((c) => c.includes('1.2.3.4'))).toBe(false);
    expect(chaves).toContain(`visitante/${hashVisitante('1.2.3.4')}`);
  });
});

describe('perguntas restantes', () => {
  it('conta para baixo a cada pergunta e consulta sem gastar', async () => {
    const { consultarRestantes } = await import('../netlify/lib/limite');
    const armazem = armazemEmMemoria();
    expect(await consultarRestantes(armazem, '1.1.1.1', AGORA)).toBe(POR_VISITANTE);
    const r = await registrarPergunta(armazem, '1.1.1.1', AGORA);
    expect(r).toEqual({ ok: true, restantes: POR_VISITANTE - 1 });
    expect(await consultarRestantes(armazem, '1.1.1.1', AGORA)).toBe(POR_VISITANTE - 1);
    expect(await consultarRestantes(armazem, '1.1.1.1', AGORA)).toBe(POR_VISITANTE - 1);
  });
});
