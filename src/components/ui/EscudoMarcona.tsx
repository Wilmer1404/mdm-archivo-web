import { useState } from 'react';

interface EscudoMarconaProps {
  className?: string;
  alt?: string;
}

export function EscudoMarcona({
  className = 'h-10 w-10',
  alt = 'Escudo de la Municipalidad Distrital de Marcona',
}: EscudoMarconaProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <svg
        viewBox="0 0 64 76"
        className={className}
        role="img"
        aria-label={alt}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M8 8C8 6.89543 8.89543 6 10 6H54C55.1046 6 56 6.89543 56 8V36C56 53.5 42.5 64.5 32 70C21.5 64.5 8 53.5 8 36V8Z"
          fill="#0F294A"
          stroke="#F59E0B"
          strokeWidth="3"
        />
        <path
          d="M14 13H50V35C50 48.5 39.8 57.4 32 62.2C24.2 57.4 14 48.5 14 35V13Z"
          fill="#1D4ED8"
          fillOpacity="0.35"
        />
        <circle cx="32" cy="27" r="9" fill="#F59E0B" />
        <path d="M16 44C22 39 27 39 32 43C37 47 42 47 48 42V50C42 54 37 56 32 58C27 56 22 54 16 50V44Z" fill="#38BDF8" />
        <text
          x="32"
          y="30"
          textAnchor="middle"
          fill="#0F294A"
          fontSize="9"
          fontWeight="700"
          fontFamily="Inter, sans-serif"
        >
          MDM
        </text>
      </svg>
    );
  }

  return (
    <img
      src="/escudo-marcona.png"
      alt={alt}
      className={`${className} object-contain`}
      onError={() => setFailed(true)}
    />
  );
}
