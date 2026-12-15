// Desenhos vetoriais locais. Os símbolos decorativos herdam a cor do controle.
const paths = {
  home: 'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 14h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2',
  needs: 'M9 5H6q-2 0-2 2v12q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
  away: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-11 3 4 5m0-5-4 5',
  health: 'M4 13c-5-8 4-13 8-7 4-6 13-1 8 7l-8 8-5-5M2 12h5l2-3 3 6 2-3h4',
  bell: 'M5 10a7 7 0 1 1 14 0q0 4 2 6.5Q22 18 19 18H5q-3 0-2-1.5Q5 14 5 10ZM10 21q2 2 4 0',
  right: 'm9 6 6 6-6 6', left:'m15 6-6 6 6 6', down:'m6 9 6 6 6-6',
  change: 'M3 8h17l-4-4M21 16H4l4 4', logout:'M10 4H5q-2 0-2 2v12q0 2 2 2h5m-1-8h12m-5-5 5 5-5 5',
  plus:'M5 12h14M12 5v14', close:'m6 6 12 12M6 18 18 6', menu:'M3 5h18M3 12h18M3 19h18',
  group:'M15 21v-2q0-5-6-5t-6 5v2M9 3a4 4 0 1 0 .01 8A4 4 0 0 0 9 3m8 1q5 3 0 7m1 4q4 1 3 6',
  baby:'M12 3c11 0 12 18 0 18S1 3 12 3m0 0q-4 5 1 4M8 11v1m8-1v1m-6 4q2 2 4 0',
  check:'M4 12l5 5L20 6', clock:'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3m0 4v5l3 2',
  alert:'M10 4q2-3 4 0l8 14q1 3-2 3H4q-3 0-2-3ZM12 9v4m0 4v.1',
  info:'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3m0 8v5m0-9v.1',
  repeat:'M17 2l4 4-4 4m4-4H7q-4 0-4 5m4 11-4-4 4-4m-4 4h14q4 0 4-5',
  edit:'m15 5 4 4m-2-6q1-1 2 0l2 2q1 1 0 2L8 20l-5 1 1-5Z',
  food:'M3 4v5q0 3 4 3t4-3V4M7 4v17m12 0V3q-5 2-5 11h5',
  sleep:'M21 13A9 9 0 1 1 11 3Q7 14 21 13M18 3v5m-2.5-2.5h5',
  diaper:'M2 6q0-1 1-1h18q1 0 1 1-1 14-10 14T2 6ZM3 9h18M3 12q6 0 6 6m12-6q-6 0-6 6',
  mood:'M12 2a10 10 0 1 0 .01 20A10 10 0 0 0 12 2M8 9v1m8-1v1m-8 4q4 5 8 0',
  milk:'m4 12 8-8 8 8-8 8q-2 2-4 0l-4-4q-2-2 0-4Zm5-5 8 8M14 5q1-2 3-2 4-4 4 2 2 2-2 5M6 11l2 2m0-5 2 2',
  medicine:'M4 12l8-8a5.65 5.65 0 0 1 8 8l-8 8a5.65 5.65 0 0 1-8-8Zm4-4 8 8',
  shirt:'m8 3-6 4 3 5 2-1v10h10V11l2 1 3-5-6-4q-4 6-8 0',
  heart:'M12 21C-8 8 7-1 12 6c6-8 19 3 0 15Z',
  filter:'M3 6h18M6 12h12m-9 6h6',
  more:'M5 12h.1m6.9 0h.1m6.9 0h.1',
};
function icon(name, size=21) {
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='more'?4:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}

const draws = {
  food: `<g transform="rotate(32 24 24)" stroke="#a34f27" stroke-width="1.9">
    <rect x="13" y="16" width="22" height="28" rx="6" fill="#fffdf3"/>
    <path fill="#ffc873" stroke="none" d="M15 26q4-4 9 0t9 0v12q0 4-5 4h-8q-5 0-5-4"/>
    <path d="M17 12q0-3 4-5v-2a3 3 0 0 1 6 0v2q4 2 4 5" fill="#ffd28f"/>
    <rect x="12" y="11" width="24" height="7" rx="3" fill="#ff9564"/>
    <path d="M29 23h4m-6 5h6m-4 5h4m-6 5h6M18 22v7" stroke-linecap="round"/>
  </g>`,
  sleep: `<path d="M24 6A19 19 0 1 0 42 29C27 37 13 19 24 6Z" fill="#b7a3f3" stroke="#6f59af" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M32 9q0 7 6 7-6 0-6 8 0-8-6-8 6 0 6-7M42 2q0 5 4 5-4 0-4 5 0-5-4-5 4 0 4-5" fill="#9771df"/>
    <path d="M12 24q2 4 5 1m4 5q1 4 5 2" stroke="#4d4173" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  diaper: `<g stroke-width="2" stroke="#388875" fill="#f5fffa" stroke-linejoin="round">
    <path d="M3 10q21-4 42 0-1 30-21 30T3 10Z" fill="#8bddc2"/>
    <path d="M4 17q20-4 40 0l-1 8q-11 0-12 14-7 3-14 0Q16 25 5 25Z"/>
    <rect x="3" y="13" width="11" height="7" rx="2" fill="#7ad6b9"/><rect x="34" y="13" width="11" height="7" rx="2" fill="#7ad6b9"/>
    <path d="M24 31q-10-7-5-10 3-2 5 2 2-4 5-2 5 3-5 10" stroke="none" fill="#5fcaab"/></g>`,
  mood: `<circle cx="24" cy="24" r="19" fill="#ffda68" stroke="#cb8a26" stroke-width="1.8"/>
    <path d="M13 21q3-6 6 0m10 0q3-6 6 0m-17 7q6 10 12 0" stroke="#724426" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <g fill="#ff9c60"><ellipse cx="13" cy="27" rx="4" ry="3"/><ellipse cx="35" cy="27" rx="4" ry="3"/></g>`,
  love: `<path d="M10 17C-1 4 32-7 24 25 46-7 61 25 14 41Q9 24 10 17Z" fill="none" stroke="#fa776b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-12 24 24)"/>`,
  wave: `<g transform="rotate(-25 24 24)" stroke="#bd711c" stroke-width="1.7" stroke-linecap="round">
    <path d="M10 29V13a3 3 0 0 1 6 0v8V7a3 3 0 0 1 6 0v13V5a3 3 0 0 1 6 0v16V10a3 3 0 0 1 6 0v17q8-8 10-4 1 2-5 10-7 12-16 11-13-1-13-15" fill="#ffcf5b"/>
    <path d="M34 27q-7 1-9 7M5 27q-2 5 1 10M38 10q4 3 3 7" fill="none"/></g>`,
};
function drawing(key) {
  return `<svg class="art" viewBox="0 0 48 48" aria-hidden="true">${draws[key]}</svg>`;
}

function avatar(person) {
  const baby = person.id === 'alice';
  const adult = person.id === 'joana';
  if (!baby && !adult) return `<span class="avatar initials">${esc(person.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase())}</span>`;
  return `<svg class="avatar" aria-hidden="true" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="32" fill="${baby?'#ffdfbb':'#ffe3d7'}"/>
    ${baby?`<path fill="#694034" d="M27 16Q19 5 35 4Q48 3 40 17M11 37Q7 13 32 13T53 37"/>
      <path d="M24 16q8-8 17 0" fill="none" stroke="#f77175" stroke-width="5"/>`:
      `<path fill="#522e29" d="M8 59C2 43 12 43 11 26Q11 6 32 6T53 26C51 39 64 43 55 61Z"/>`}
    <path d="M9 65Q14 50 32 51T55 65" fill="${baby?'#f47c71':'#ad97cb'}"/>
    <g fill="#ffbe93">
      <circle cx="12" cy="37" r="5"/><circle cx="52" cy="37" r="5"/>
      <ellipse cx="32" cy="35" rx="20" ry="19"/>
    </g>
    <path d="${baby?'M11 33q-3-17 20-19 24 0 22 20L40 22q-6 8-17 8 5-3 5-7-6 9-17 10':'M11 35Q9 10 30 11q26-2 23 24-12-4-17-19-6 13-25 19'}" fill="${baby?'#694034':'#522e29'}"/>
    <g fill="#462a25"><ellipse cx="24" cy="36" rx="1.9" ry="2.6"/><ellipse cx="40" cy="36" rx="1.9" ry="2.6"/></g>
    <g fill="#fa9279"><ellipse cx="19" cy="41" rx="4" ry="2.5"/><ellipse cx="45" cy="41" rx="4" ry="2.5"/></g>
    <path d="M28 43q4 5 8 0" fill="none" stroke="#733d33" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}
