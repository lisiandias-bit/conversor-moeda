// Lista fechada dos eventos de uso que o app conta. Compartilhada pelo app e pelo servidor,
// para que só estes nomes sejam aceitos. Nenhum evento carrega dado pessoal, valor ou moeda.

export const EVENTOS = [
  'visita', // abriu o app
  'calculo', // calculou o preço real de uma compra
  'contaGlobalMaisBarata', // a comparação mostrou a conta global como a forma mais barata
  'adicionarViagem', // guardou uma compra em Minha viagem
  'pergunta', // fez uma pergunta ao assistente
  'foto', // leu o preço de uma etiqueta pela foto
  'abaCambio', // abriu a aba Câmbio
  'abaViagem', // abriu a aba Minha viagem
  'instalar' // tocou em Instalar
] as const;

export type Evento = (typeof EVENTOS)[number];

export function eventoValido(nome: unknown): nome is Evento {
  return typeof nome === 'string' && (EVENTOS as readonly string[]).includes(nome);
}
