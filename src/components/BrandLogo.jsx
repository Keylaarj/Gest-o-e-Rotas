export default function BrandLogo({ size = 'md', className = '' }) {
  const isLarge = size === 'lg';
  const iconSize = isLarge ? 42 : 32;

  return (
    <div className={`brand-logo-container ${isLarge ? 'lg' : ''} ${className}`}>
      <div className="brand-logo-emblem" style={{ width: iconSize, height: iconSize }}>
        <svg
          width={isLarge ? 26 : 20}
          height={isLarge ? 26 : 20}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Rota logística estilizada: nó de partida, rota conectada e destino com seta */}
          <circle cx="5" cy="18" r="2.5" fill="#FFFFFF" />
          <path
            d="M5 15.5V12C5 8.68629 7.68629 6 11 6H15.5"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M13.5 3.5L16.5 6L13.5 8.5"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="18" r="2.5" stroke="#FFFFFF" strokeWidth="2.5" />
          <path
            d="M11 18H16.5"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="2 3"
          />
        </svg>
      </div>
      <div className="brand-logo-text">
        <span className="brand-title">
          Gestão e <b className="brand-highlight">Rotas</b>
        </span>
        {isLarge && <span className="brand-tagline">Logística & Rastreamento Inteligente</span>}
      </div>
    </div>
  );
}
