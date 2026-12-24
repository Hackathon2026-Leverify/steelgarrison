import React from 'react';
/** Six original commanders, drawn as layered vector busts. */
const F = {
  rook: { name: 'Imani Rook', bg: ['#ffd45c', '#ef8a24'], skin: ['#9a5f3e', '#7c4729'], coat: '#17697a', trim: '#ffc83c', hair: '#241a18', style: 'beret', brow: '#1c1210', lip: '#7a3226' },
  vale: { name: 'Soren Vale', bg: ['#8fd8ff', '#2a78c0'], skin: ['#f0c09a', '#d39a70'], coat: '#39506e', trim: '#e8eef2', hair: '#c98a3c', style: 'goggles', brow: '#8d5a22', lip: '#b3614e' },
  halloran: { name: 'Tess Halloran', bg: ['#ff9d86', '#c8341f'], skin: ['#f5cdb0', '#dba582'], coat: '#4d6635', trim: '#ffc83c', hair: '#b5391f', style: 'long', brow: '#7d2715', lip: '#b8453a' },
  finch: { name: 'Marlow Finch', bg: ['#a6e0b4', '#2f8a5a'], skin: ['#e2a878', '#c08552'], coat: '#5a4632', trim: '#e9c96a', hair: '#3a2b24', style: 'beard', brow: '#2c1f19', lip: '#9a5140' },
  okoro: { name: 'Dayo Okoro', bg: ['#e2c3ff', '#7a47b8'], skin: ['#7a4a30', '#5d3520'], coat: '#8d2430', trim: '#ffc83c', hair: '#191212', style: 'cap', brow: '#120c0b', lip: '#5f2a20' },
  reyes: { name: 'Lucia Reyes', bg: ['#9ff2de', '#128080'], skin: ['#d99e72', '#b97c50'], coat: '#22313a', trim: '#e4492f', hair: '#1c1a26', style: 'bob', brow: '#15131c', lip: '#a3403a' },
};
export const officerName = (id) => F[id].name;
export function Portrait({ id = 'rook', size = 48 }) {
  const f = F[id] || F.rook, u = `p-${id}`, long = f.style === 'long' || f.style === 'bob';
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={f.name} className="portrait">
      <defs>
        <linearGradient id={`${u}b`} x2="0" y2="1"><stop stopColor={f.bg[0]} /><stop offset="1" stopColor={f.bg[1]} /></linearGradient>
        <linearGradient id={`${u}s`} x2="1" y2=".3"><stop offset=".45" stopColor={f.skin[0]} /><stop offset="1" stopColor={f.skin[1]} /></linearGradient>
        <linearGradient id={`${u}c`} x2="0" y2="1"><stop stopColor={f.coat} /><stop offset="1" stopColor="#0f2029" /></linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${u}b)`} />
      <path d="M0 62L100 20v14L0 76zM0 90l100-42v6L0 96z" fill="#fff" opacity=".16" />
      {long && <path d={f.style === 'long' ? 'M27 44c-4 20-6 34-10 44h26l14 0h26c-6-12-6-26-9-44z' : 'M26 42c-3 14-3 22-1 30h50c2-8 2-16-1-30z'} fill={f.hair} />}
      <path d="M6 104c2-20 14-27 31-30h26c17 3 29 10 31 30z" fill={`url(#${u}c)`} />
      <path d="M40 62h20v15c-4 7-16 7-20 0z" fill={f.skin[1]} />
      <path d="M37 73l13 15 13-15 7 3-14 24H44L30 76z" fill={f.trim} opacity=".95" /><path d="M41 74l9 13 9-13 4 1.500-13 21-13-21z" fill="#10242e" />
      <path d="M12 86c5-6 10-8 17-10l2 7c-7 1-12 4-17 9zM88 86c-5-6-10-8-17-10l-2 7c7 1 12 4 17 9z" fill={f.trim} /><circle cx="24" cy="93" r="3" fill={f.trim} /><path d="M68 91h13v3H68zM68 96h9v3h-9z" fill="#e4492f" />
      <ellipse cx="28.500" cy="48" rx="4.500" ry="7" fill={f.skin[0]} /><ellipse cx="71.500" cy="48" rx="4.500" ry="7" fill={f.skin[1]} />
      <path d="M30 38c0-15 9-21 20-21s20 6 20 21c0 14-3 21-8 26-4 4-8 6-12 6s-8-2-12-6c-5-5-8-12-8-26z" fill={`url(#${u}s)`} />
      {f.style === 'beard' && <path d="M30 44c0 14 3 20 8 25 4 4 8 6 12 6s8-2 12-6c5-5 8-11 8-25-2 6-4 9-8 10-6-3-18-3-24 0-4-1-6-4-8-10z" fill={f.hair} />}
      <path d="M52 40c1 5 4 9 3 12-1 2-5 2-7 1" fill="none" stroke={f.skin[1]} strokeWidth="2.200" strokeLinecap="round" />
      {[41, 59].map((x) => <g key={x}><path d={`M${x - 5.500} 44c2-4 9-4 11 0-2 3-9 3-11 0z`} fill="#fff" /><circle cx={x + 0.4} cy="43.800" r="2.700" fill="#2a1c17" /><circle cx={x + 1.3} cy="42.800" r=".9" fill="#fff" /><path d={`M${x - 6} 43.500c2-4.200 10-4.200 12 0`} fill="none" stroke="#24140f" strokeWidth="1.500" /></g>)}
      <path d="M34 37.500c3-3 8-3 12-1M54 36.500c4-2 9-2 12 1" stroke={f.brow} strokeWidth="2.900" fill="none" strokeLinecap="round" />
      <path d="M43 59.500c4 2.500 10 2.500 14-.500-1 4-4 5.500-7 5.500s-6-1.500-7-5z" fill={f.lip} /><path d="M43.500 59.800c4 1.800 9 1.800 13-.200" stroke="#fff" strokeWidth="1.300" fill="none" opacity=".7" />
      {f.style === 'beret' && <><path d="M29 40c-1-8 1-13 5-16 8 3 24 3 32 0 4 3 6 8 5 16-2-6-4-9-6-10-9 3-21 3-30 0-3 1-5 4-6 10z" fill={f.hair} /><path d="M24 28c0-14 14-20 30-19 15 1 26 6 25 14-1 6-9 5-13 6-13 3-27 3-35 1-3 0-7 1-7-2z" fill="#c8341f" /><path d="M28 27c10 4 28 4 40 0l1 4c-13 4-30 4-41 0z" fill="#8d2013" /><path d="M36 13l2.500 5 5.500.700-4 3.800 1 5.500-5-2.600-5 2.600 1-5.500-4-3.800 5.500-.700z" fill="#ffd45c" /></>}
      {f.style === 'goggles' && <><path d="M28 42c-3-18 6-29 22-29s26 10 22 29c-2-7-4-11-7-13-7 2-14 1-19-2-4 4-9 5-12 5-3 2-5 5-6 10z" fill={f.hair} /><path d="M27 27h46v5H27z" fill="#33261e" /><rect x="31" y="21" width="17" height="13" rx="6" fill="#8fe0f2" stroke="#2c3a42" strokeWidth="3" /><rect x="52" y="21" width="17" height="13" rx="6" fill="#8fe0f2" stroke="#2c3a42" strokeWidth="3" /><path d="M35 25l5-1M56 25l5-1" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></>}
      {f.style === 'long' && <path d="M27 50c-4-22 4-37 23-37s28 14 23 37c-2-9-5-15-10-19-6 1-17 0-22-6-3 7-9 9-11 12-2 4-3 8-3 13z" fill={f.hair} />}
      {f.style === 'bob' && <path d="M26 56c-5-26 4-43 24-43s29 16 24 43c-3-4-5-12-6-21-12 1-26 0-35-3-2 8-4 18-7 24z" fill={f.hair} />}
      {f.style === 'beard' && <path d="M29 41c-3-16 6-27 21-27 16 0 24 11 21 27-2-5-3-9-6-12-8 2-22 2-30 0-3 3-4 7-6 12z" fill={f.hair} />}
      {f.style === 'cap' && <><path d="M29 38h42v-7H29z" fill={f.hair} /><path d="M25 26c-3-9 9-17 25-17s28 8 25 17c-1 3-4 4-6 4H31c-2 0-5-1-6-4z" fill="#f4f0e4" /><path d="M29 27h42v7H29z" fill="#10242e" /><path d="M29 34c12-3 30-3 42 0 1 4-3 5-6 4-9-2-21-2-30 0-3 1-7 0-6-4z" fill="#0b181f" /><path d="M50 14l2.500 5 5.500.700-4 3.800 1 5.500-5-2.600-5 2.600 1-5.500-4-3.800 5.500-.700z" fill="#ffc83c" /></>}
    </svg>
  );
}
