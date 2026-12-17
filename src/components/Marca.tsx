// Símbolo do Escuta: uma etiqueta de preço com o sinal de "igual" no lugar do furo.
// A promessa da marca em uma forma: o preço da etiqueta, igual ao da fatura.
export function Marca({ tamanho = 34 }: { tamanho?: number }) {
  return (
    <svg className="marca" width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="var(--lima)" />
      <path
        d="M9 9.5c0-.83.67-1.5 1.5-1.5h8.38c.4 0 .78.16 1.06.44l4.62 4.62c.59.59.59 1.54 0 2.12l-7.88 7.88a1.5 1.5 0 0 1-2.12 0L9.44 18.94A1.5 1.5 0 0 1 9 17.88V9.5Z"
        fill="var(--lima-escuro)"
      />
      <path d="M12.5 12.6h4.4M12.5 15.4h4.4" stroke="var(--lima)" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
