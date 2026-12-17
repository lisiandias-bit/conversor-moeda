// Ícones de traço simples, herdam a cor do texto (currentColor).
const base = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true
};

export const IconeCartao = () => (
  <svg {...base}>
    <rect x="2.5" y="5" width="19" height="14" rx="3" />
    <path d="M2.5 10h19M6.5 15h4" />
  </svg>
);

export const IconeGlobo = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
  </svg>
);

export const IconeNotas = () => (
  <svg {...base}>
    <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6 9.5v5M18 9.5v5" />
  </svg>
);

export const IconeEtiqueta = () => (
  <svg {...base}>
    <path d="M3 12V4.5A1.5 1.5 0 0 1 4.5 3H12l9 9-9 9-9-9Z" />
    <circle cx="8" cy="8" r="1.4" />
  </svg>
);

export const IconeTroca = () => (
  <svg {...base}>
    <path d="M7 4 3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7" />
  </svg>
);

export const IconeBanco = () => (
  <svg {...base}>
    <path d="M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3.5 20.5h17" />
  </svg>
);

export const IconeRecibo = () => (
  <svg {...base}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
    <path d="M9 8h6M9 12h6" />
  </svg>
);

export const IconeFaisca = () => (
  <svg {...base}>
    <path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" />
    <path d="M19 15.5c.2 1.4.9 2.1 2.3 2.3-1.4.2-2.1.9-2.3 2.3-.2-1.4-.9-2.1-2.3-2.3 1.4-.2 2.1-.9 2.3-2.3Z" />
  </svg>
);

export const IconeEnviar = () => (
  <svg {...base}>
    <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
  </svg>
);

export const IconeSeta = () => (
  <svg {...base} width={18} height={18}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const IconeBusca = () => (
  <svg {...base} width={20} height={20}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

export const IconeFechar = () => (
  <svg {...base} width={20} height={20}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const IconeMais = () => (
  <svg {...base} width={20} height={20}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconeCheck = () => (
  <svg {...base} width={18} height={18}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

export const IconeNovo = () => (
  <svg {...base} width={20} height={20}>
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

export const IconeInstalar = () => (
  <svg {...base} width={18} height={18}>
    <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
  </svg>
);

/** O ícone de Compartilhar do Safari (quadrado com seta para cima), para a pessoa reconhecer o botão. */
export const IconeCompartilhar = () => (
  <svg {...base} width={20} height={20}>
    <path d="M12 3v12M8 7l4-4 4 4M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" />
  </svg>
);

export const IconeAdicionar = () => (
  <svg {...base} width={20} height={20}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M12 8.5v7M8.5 12h7" />
  </svg>
);

export const IconeMicrofone = () => (
  <svg {...base} width={20} height={20}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </svg>
);

export const IconeParar = () => (
  <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden="true">
    <rect x="3" y="3" width="10" height="10" rx="2.5" fill="currentColor" />
  </svg>
);

export const IconeCamera = () => (
  <svg {...base} width={22} height={22}>
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" />
    <circle cx="12" cy="12.5" r="3.5" />
  </svg>
);

export const IconeMala = () => (
  <svg {...base} width={20} height={20}>
    <rect x="4" y="7" width="16" height="13" rx="2.5" />
    <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M9 11v5M15 11v5" />
  </svg>
);

export const IconeLixo = () => (
  <svg {...base} width={18} height={18}>
    <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
  </svg>
);
