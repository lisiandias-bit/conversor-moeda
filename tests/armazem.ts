import type { Armazem } from '../netlify/lib/limite';

/** Armazém em memória que imita o Netlify Blobs nos testes. */
export function armazemEmMemoria(): Armazem & { dados: Map<string, unknown> } {
  const dados = new Map<string, unknown>();
  return {
    dados,
    get: async (chave) => dados.get(chave) ?? null,
    setJSON: async (chave, valor) => void dados.set(chave, valor)
  };
}
