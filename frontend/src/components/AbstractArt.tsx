export function LuxuryBlueBackground() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-[#F5F8FC] pointer-events-none select-none">
      {/* Composición Geométrica Original — Esquina Superior Derecha */}
      <svg
        viewBox="0 0 420 340"
        className="absolute top-0 right-0 w-64 sm:w-80 md:w-[430px] h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Arco base celeste suave anclado a la esquina */}
        <path
          d="M210 0H420V210C304.02 210 210 115.98 210 0Z"
          fill="#DBEAFE"
        />

        {/* Arco azul rey superpuesto */}
        <path
          d="M300 0H420V120C353.726 120 300 66.274 300 0Z"
          fill="#2563EB"
        />

        {/* Anillo geométrico delineado */}
        <circle
          cx="185"
          cy="78"
          r="42"
          stroke="#3B82F6"
          strokeWidth="3.5"
          fill="#EFF6FF"
          fillOpacity="0.6"
        />

        {/* Cuadrante azul rey inferior izquierdo */}
        <path
          d="M185 120H275V210C225.294 210 185 169.706 185 120Z"
          fill="#1D4ED8"
        />

        {/* Bloque modular azul marino con barras verticales */}
        <rect x="275" y="120" width="90" height="90" fill="#0F172A" />
        <rect x="294" y="140" width="6" height="50" rx="3" fill="#FFFFFF" />
        <rect x="309" y="140" width="6" height="50" rx="3" fill="#93C5FD" />
        <rect x="324" y="140" width="6" height="50" rx="3" fill="#FFFFFF" />
        <rect x="339" y="140" width="6" height="50" rx="3" fill="#06B6D4" />

        {/* Acentos flotantes: círculo turquesa, píldora y rombo delineado */}
        <circle cx="152" cy="178" r="14" fill="#06B6D4" />
        <rect x="230" y="242" width="76" height="10" rx="5" fill="#93C5FD" />
        <rect
          x="352"
          y="228"
          width="30"
          height="30"
          rx="4"
          transform="rotate(45 352 228)"
          stroke="#1D4ED8"
          strokeWidth="3"
        />

        {/* Mini matriz de puntos */}
        <circle cx="88" cy="44" r="3.5" fill="#0F172A" />
        <circle cx="104" cy="44" r="3.5" fill="#2563EB" />
        <circle cx="120" cy="44" r="3.5" fill="#06B6D4" />
        <circle cx="88" cy="60" r="3.5" fill="#93C5FD" />
        <circle cx="104" cy="60" r="3.5" fill="#0F172A" />
      </svg>

      {/* Composición Geométrica Original — Esquina Inferior Izquierda */}
      <svg
        viewBox="0 0 500 320"
        className="absolute bottom-0 left-0 w-72 sm:w-[440px] md:w-[540px] h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Cuarto de círculo celeste base */}
        <path
          d="M0 110C115.98 110 210 204.02 210 320H0V110Z"
          fill="#DBEAFE"
        />

        {/* Cuarto de círculo azul brillante interior */}
        <path
          d="M0 185C74.558 185 135 245.442 135 320H0V185Z"
          fill="#2563EB"
        />

        {/* Cuadrado suave inclinado de apoyo */}
        <rect
          x="170"
          y="132"
          width="40"
          height="40"
          rx="8"
          transform="rotate(20 170 132)"
          fill="#BFDBFE"
        />

        {/* Anillo delineado flotante */}
        <circle cx="96" cy="112" r="34" stroke="#1D4ED8" strokeWidth="3.5" fill="none" />

        {/* Semicírculo azul rey con centro turquesa */}
        <path
          d="M235 215C235 165.294 275.294 125 325 125C374.706 125 415 165.294 415 215H235Z"
          fill="#1D4ED8"
        />
        <path
          d="M285 215C285 192.909 302.909 175 325 175C347.091 175 365 192.909 365 215H285Z"
          fill="#06B6D4"
        />

        {/* Trapecio azul marino con líneas limpias */}
        <path d="M135 320L235 215H365V320H135Z" fill="#0F172A" />
        <rect x="235" y="246" width="88" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="235" y="264" width="60" height="6" rx="3" fill="#93C5FD" />
        <rect x="235" y="282" width="100" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.4" />

        {/* Puntos geométricos laterales */}
        <circle cx="415" cy="272" r="11" fill="#06B6D4" />
        <circle cx="448" cy="264" r="4.5" fill="#1D4ED8" />
        <circle cx="448" cy="284" r="4.5" fill="#93C5FD" />
      </svg>
    </div>
  );
}

export function LoginAbstractArtwork() {
  return (
    <svg
      viewBox="0 0 420 420"
      className="w-full h-full object-cover"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="420" height="420" fill="#EFF6FF" />

      {/* Bloque superior derecho azul rey */}
      <path d="M210 0H420V210L210 0Z" fill="#1D4ED8" />
      <path d="M210 0H340V130L210 0Z" fill="#3B82F6" />

      {/* Semicírculo grande azul rey */}
      <path d="M0 240C0 151.634 71.6344 80 160 80C248.366 80 320 151.634 320 240H0Z" fill="#2563EB" />
      <circle cx="160" cy="240" r="95" fill="#EFF6FF" />

      {/* Triángulos y acento turquesa */}
      <path d="M40 20L140 120L40 220V20Z" fill="#0F172A" />
      <path d="M40 70L95 120L40 170V70Z" fill="#06B6D4" />

      {/* Chevrón derecho */}
      <path d="M260 40L360 140L260 240L230 210L300 140L230 70L260 40Z" fill="#0F172A" />

      {/* Bloque inferior azul marino y azul rey */}
      <rect x="0" y="240" width="420" height="180" fill="#0F172A" />
      <path d="M0 240H120L0 360V240Z" fill="#1D4ED8" />
      <path d="M310 240H420V350L310 240Z" fill="#2563EB" />

      {/* Detalles geométricos */}
      <circle cx="385" cy="180" r="5" fill="#06B6D4" />
      <circle cx="385" cy="198" r="5" fill="#93C5FD" />
      <circle cx="385" cy="216" r="5" fill="#0F172A" />
      <path d="M165 20L215 70" stroke="#0F172A" strokeWidth="8" />
      <path d="M190 20L240 70" stroke="#93C5FD" strokeWidth="8" />
    </svg>
  );
}

export function BrandGeometricMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <path d="M7 9H17L12 16L17 23H7V9Z" fill="#2563EB" />
      <circle cx="22" cy="12" r="3.5" fill="#06B6D4" />
      <rect x="19" y="18" width="6" height="5" rx="1" fill="#FFFFFF" />
    </svg>
  );
}