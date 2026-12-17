const CHAVE = 'cambio:recentes';
const MAX = 5;

export function lerRecentes(): string[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(lista) ? lista.filter((c) => typeof c === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function registrarRecente(codigo: string): void {
  const lista = [codigo, ...lerRecentes().filter((c) => c !== codigo)].slice(0, MAX);
  localStorage.setItem(CHAVE, JSON.stringify(lista));
}
