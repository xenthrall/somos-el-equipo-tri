import React from "react";

export function TriLogo({ width = 104, height = 82 }) {
  return (
    <svg viewBox="0 0 260 205" width={width} height={height} role="img" aria-label="Logo Tri">
      <rect x="0" y="0" width="260" height="205" rx="24" fill="#ffffff" />
      <g fill="#5b2c83" transform="translate(20, 4)">
        <path d="M28 30 H102 V48 H76 V106 C76 120 84 127 97 127 C102 127 107 126 111 123 V143 C105 146 97 147 88 147 C64 147 54 131 54 107 V48 H28 Z" />
        <path d="M118 63 H139 V80 C144 68 154 61 167 61 C170 61 172 61 175 62 V82 C171 81 167 81 164 81 C149 81 140 91 140 108 V145 H118 Z" />
        <rect x="181" y="63" width="22" height="82" rx="3" />
        <circle cx="192" cy="41" r="12.5" />
      </g>
      <text
        x="130"
        y="180"
        textAnchor="middle"
        fill="#4a276b"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        fontSize="10.2"
        fontWeight="700"
        letterSpacing="1.05"
      >
        TALENT · RECRUITMENT · INNOVATION
      </text>
    </svg>
  );
}
