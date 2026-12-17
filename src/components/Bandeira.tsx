import { urlBandeira } from '../lib/bandeiras';

/** Bandeira redonda da moeda; sem bandeira, mostra as duas primeiras letras do código. */
export function Bandeira({ codigo, tamanho = 24 }: { codigo: string; tamanho?: number }) {
  const url = urlBandeira(codigo);
  return (
    <span className="bandeira" style={{ width: tamanho, height: tamanho }} aria-hidden="true">
      {url ? <img src={url} alt="" loading="lazy" decoding="async" /> : codigo.slice(0, 2)}
    </span>
  );
}
