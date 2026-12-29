<template>
  <svg viewBox="0 0 185 170" aria-hidden="true">
    <defs>
      <linearGradient id="planet" x2=".55" y2=".9">
        <stop stop-color="#fff"/><stop offset=".22" stop-color="#a4eaff"/><stop offset=".58" stop-color="#70adff"/><stop offset="1" stop-color="#3051dc"/>
      </linearGradient>
      <linearGradient id="ring" x1="0" x2="1">
        <stop stop-color="#82dfff"/><stop offset=".5" stop-color="white"/><stop offset="1" stop-color="#a7e8ff"/>
      </linearGradient>
      <clipPath id="globe"><circle r="43"/></clipPath>
    </defs>
    <g transform="translate(98 82) rotate(-26)">
      <ellipse rx="103" ry="62" fill="none" stroke="#bdeaff" opacity=".4" stroke-dasharray="3 5"/>
      <ellipse rx="85" ry="49" fill="none" stroke="#e0fbff" opacity=".19"/>
      <ellipse rx="78" ry="16" fill="none" stroke="#9ac8ff" stroke-width="5"/>
      <circle r="43" fill="url(#planet)"/>
      <g clip-path="url(#globe)" fill="none" stroke="white">
        <path d="M-44 -31 Q0 -20 44 -31 M-44 -24 Q0 -13 44 -24 M-44 19 Q0 28 44 19" stroke-width="4" opacity=".2"/>
        <path d="M-44 -13 Q0 -5 44 -13 M-44 29 Q0 38 44 29" stroke-width="8" opacity=".15"/>
      </g>
      <path d="M-78 0a78 16 0 0 0 156 0" fill="none" stroke="url(#ring)" stroke-width="5" stroke-linecap="round"/>
      <circle cx="-71" cy="-27" r="7" fill="#ffd681"/>
      <circle cx="38" cy="45" r="4" fill="#97f1fa"/>
    </g>
    <path d="M51 15q0 10 9 10-9 0-9 10 0-10-9-10 9 0 9-10M137 116q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8" fill="white"/>
    <g fill="#fff6be"><circle cx="98" cy="20" r="2"/><circle cx="38" cy="133" r="2.5"/><circle cx="163" cy="78" r="2"/></g>
  </svg>
</template>
