import React from "react";

export function TriLogo({ width = 84, height = 72 }) {
  return (
    <svg viewBox="0 0 220 190" width={width} height={height} role="img" aria-label="Logo Tri">
      <rect x="0" y="0" width="220" height="190" rx="22" fill="#ffffff" />
      <g fill="#5b2c83">
        <path d="M28 32 H102 V50 H76 V108 C76 122 84 129 97 129 C102 129 107 128 111 125 V145 C105 148 97 149 88 149 C64 149 54 133 54 109 V50 H28 Z" />
        <path d="M118 65 H139 V82 C144 70 154 63 167 63 C170 63 172 63 175 64 V84 C171 83 167 83 164 83 C149 83 140 93 140 110 V147 H118 Z" />
        <rect x="181" y="65" width="22" height="82" rx="3" />
        <circle cx="192" cy="43" r="12.5" />
      </g>
      <text
        x="110"
        y="174"
        textAnchor="middle"
        fill="#5e4b73"
        fontFamily="Plus Jakarta Sans, Arial, sans-serif"
        fontSize="10.5"
        fontWeight="700"
        letterSpacing="1.4"
      >
        TALENT · RECRUITMENT · INNOVATION
      </text>
    </svg>
  );
}
