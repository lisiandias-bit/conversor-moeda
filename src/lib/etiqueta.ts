import { ErroAssistente } from './assistente';
import type { Idioma } from './casa';
import type { Tradutor } from './i18n';

export interface LeituraEtiqueta {
  preco: number;
  moeda: string | null;
  descricao: string | null;
  restantes: number | null;
}

const LADO_MAXIMO = 1280;

/** Reduz a foto no aparelho antes de enviar: menos dados móveis e resposta mais rápida. */
async function reduzirFoto(arquivo: File): Promise<string> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}

/** Manda a foto para a IA ler preço e moeda. Quem calcula continua sendo o app. */
export async function lerEtiqueta(arquivo: File, moedaAtual: string, idioma: Idioma, t: Tradutor): Promise<LeituraEtiqueta> {
  let imagem: string;
  try {
    imagem = await reduzirFoto(arquivo);
  } catch {
    throw new ErroAssistente(t('erro.abrirFoto'));
  }
  const resposta = await fetch('/api/etiqueta', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imagem, moedaAtual, idioma })
  }).catch(() => null);
  if (!resposta) throw new ErroAssistente(t('erro.semInternetFoto'));
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados?.ok) {
    throw new ErroAssistente(dados?.erro ?? t('erro.foto'), dados?.restantes ?? null);
  }
  return { preco: dados.preco, moeda: dados.moeda, descricao: dados.descricao, restantes: dados.restantes ?? null };
}
