// URLs das bandeiras em SVG (pacote country-flag-icons). O Vite só publica as que
// o app pode usar, e o navegador baixa cada uma só quando ela aparece na tela.
import { paisBandeira } from './moedas';

const arquivos = import.meta.glob('/node_modules/country-flag-icons/3x2/*.svg', {
  query: '?url',
  import: 'default',
  eager: true
}) as Record<string, string>;

const porPais = new Map(
  Object.entries(arquivos).map(([caminho, url]) => [caminho.slice(-6, -4), url])
);

export function urlBandeira(codigoMoeda: string): string | undefined {
  const pais = paisBandeira(codigoMoeda);
  return pais ? porPais.get(pais) : undefined;
}
