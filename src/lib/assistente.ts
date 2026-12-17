import type { Idioma } from './casa';
import type { Calculo, Contexto } from './ferramentas';

export interface MensagemAssistente {
  role: 'user' | 'assistant';
  content: string;
  /** Cálculos feitos pelo motor do app para esta resposta (só do assistente). */
  calculos?: Calculo[];
}

/** Falha com mensagem legível; `restantes` = 0 quando o limite de uso acabou. */
export class ErroAssistente extends Error {
  constructor(mensagem: string, readonly restantes: number | null = null) {
    super(mensagem);
  }
}

/** Envia a conversa ao assistente. */
export async function perguntar(
  mensagens: MensagemAssistente[],
  contexto: Contexto,
  idioma: Idioma,
  erroPadrao: string
): Promise<{ mensagem: MensagemAssistente; restantes: number | null }> {
  const resposta = await fetch('/api/assistente', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // Só texto vai para o servidor; os cartões de cálculo ficam na tela.
      mensagens: mensagens.map(({ role, content }) => ({ role, content })),
      taxas: contexto.taxas,
      spreads: contexto.spreads,
      casa: contexto.casa,
      tarifas: contexto.tarifas,
      idioma
    })
  });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados?.ok) {
    throw new ErroAssistente(dados?.erro ?? erroPadrao, dados?.restantes ?? null);
  }
  return {
    mensagem: { role: 'assistant', content: dados.resposta, calculos: dados.calculos ?? [] },
    restantes: typeof dados.restantes === 'number' ? dados.restantes : null
  };
}

/** Quantas perguntas ainda cabem nesta hora (null se não der para saber, ex.: offline). */
export async function consultarRestantes(): Promise<number | null> {
  try {
    const resposta = await fetch('/api/assistente');
    if (!resposta.ok) return null;
    const dados = await resposta.json();
    return typeof dados?.restantes === 'number' ? dados.restantes : null;
  } catch {
    return null;
  }
}

// A conversa fica salva no aparelho, para não sumir ao recarregar ou fechar o app.
const CHAVE_CONVERSA = 'cambio:conversa';
const MAX_SALVAS = 30;

export function lerConversa(): MensagemAssistente[] {
  try {
    const salvas = JSON.parse(localStorage.getItem(CHAVE_CONVERSA) ?? '[]');
    return Array.isArray(salvas)
      ? salvas.filter((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string')
      : [];
  } catch {
    return [];
  }
}

export function salvarConversa(mensagens: MensagemAssistente[]): void {
  try {
    if (mensagens.length === 0) localStorage.removeItem(CHAVE_CONVERSA);
    else localStorage.setItem(CHAVE_CONVERSA, JSON.stringify(mensagens.slice(-MAX_SALVAS)));
  } catch {
    // Sem espaço no aparelho: a conversa só não fica salva.
  }
}
