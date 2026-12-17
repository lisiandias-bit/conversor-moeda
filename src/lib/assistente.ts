import type { Calculo, Contexto } from './ferramentas';

export interface MensagemAssistente {
  role: 'user' | 'assistant';
  content: string;
  /** Cálculos feitos pelo motor do app para esta resposta (só do assistente). */
  calculos?: Calculo[];
}

/** Envia a conversa ao assistente. Lança Error com mensagem legível em caso de falha. */
export async function perguntar(mensagens: MensagemAssistente[], contexto: Contexto): Promise<MensagemAssistente> {
  const resposta = await fetch('/api/assistente', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // Só texto vai para o servidor; os cartões de cálculo ficam na tela.
      mensagens: mensagens.map(({ role, content }) => ({ role, content })),
      taxas: contexto.taxas,
      spreads: contexto.spreads
    })
  });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados?.ok) {
    throw new Error(dados?.erro ?? 'O assistente não respondeu. Tente de novo.');
  }
  return { role: 'assistant', content: dados.resposta, calculos: dados.calculos ?? [] };
}
