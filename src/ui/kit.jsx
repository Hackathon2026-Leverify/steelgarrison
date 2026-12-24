import React, { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as G from '../game/store.js';
import { RES_NAME, ITEMS } from '../game/config.js';
import { iconUrl } from './icons.js';
import { play } from '../game/audio.js';
import { clock, short } from '../gfx/overlay.js';

export const UI = createContext(null);
export const useUI = () => useContext(UI);
export const useGame = () => { useSyncExternalStore(G.subscribe, G.getVersion); return G.S; };
export { clock, short };
export const num = (n) => Math.floor(n).toLocaleString('en');

export const Icon = ({ n, s = 24, className = '' }) => <img src={iconUrl(n)} width={s} height={s} alt="" draggable="false" className={`ic ${className}`} />;

/** Glossy game button. Disabled buttons explain themselves through `why` instead of going dead. */
export function Btn({ tone = 'gold', size = '', icon, children, sub, why, onClick, className = '', sound = 'click', ...p }) {
  const [shake, setShake] = useState(0);
  const go = (e) => { if (why) { play('deny'); setShake((k) => k + 1); toastWhy(why); return; } play(sound); onClick?.(e); };
  return <button type="button" key={`b${shake}`} className={`btn ${tone} ${size} ${why ? 'off' : ''} ${shake ? 'shake' : ''} ${className}`} aria-disabled={!!why} onClick={go} {...p}>{icon && <Icon n={icon} s={size === 'sm' ? 18 : 24} />}<span className="btn-t">{children}{sub && <small>{sub}</small>}</span></button>;
}
let whyFn = () => {}; export const bindWhy = (f) => { whyFn = f; }; const toastWhy = (t) => whyFn(t);

export const Bar = ({ v, tone = 'go', children, h }) => <div className={`bar ${tone}`} style={h ? { height: h } : undefined} role="progressbar" aria-valuenow={Math.round(Math.min(1, Math.max(0, v)) * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.min(100, Math.max(0, v * 100))}%` }} />{children && <b>{children}</b>}</div>;

/** Cost chips: what it takes against what you hold, red when short. */
export function Cost({ cost, times = 1 }) {
  const s = useGame(); return <div className="cost">{Object.entries(cost).map(([k, v]) => { const have = k === 'diamonds' ? s.diamonds : k === 'energy' ? s.energy : s.res[k], bad = have < v * times; return <span key={k} className={bad ? 'short' : ''} title={RES_NAME[k]}><Icon n={k} s={20} /><b>{short(have)}</b>/{short(v * times)}</span>; })}</div>;
}
export const rewardList = (r) => Object.entries(r || {}).flatMap(([k, v]) => (k === 'items' ? Object.entries(v).map(([i, n]) => ({ icon: i, n, name: ITEMS[i].name })) : [{ icon: k, n: v, name: RES_NAME[k] }]));
export const Rewards = ({ r, big }) => <div className={`rewards ${big ? 'big' : ''}`}>{rewardList(r).map((x, i) => <span key={x.icon} title={x.name} style={{ '--i': i }}><Icon n={x.icon} s={big ? 40 : 22} /><b>{big ? short(x.n) : `×${short(x.n)}`}</b></span>)}</div>;

/** Focus is trapped in dialogs and returns to where it was. */
export function Modal({ title, onClose, children, wide, tone = '', foot, icon }) {
  const ref = useRef(); useEffect(() => { const back = document.activeElement; ref.current?.focus({ preventScroll: true }); const key = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose?.(); } if (e.key === 'Tab') { const f = [...ref.current.querySelectorAll('button,input,textarea,[tabindex="0"]')]; if (!f.length) return; const a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } }; const el = ref.current; el.addEventListener('keydown', key); return () => { el.removeEventListener('keydown', key); back?.focus?.({ preventScroll: true }); }; }, []);
  return <div className="scrim" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}><section ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`modal ${wide ? 'wide' : ''} ${tone}`}><header>{icon && <Icon n={icon} s={30} />}<h2>{title}</h2>{onClose && <button type="button" className="x" aria-label="Close" onClick={() => { play('click'); onClose(); }}><i /></button>}</header><div className="body">{children}</div>{foot && <footer>{foot}</footer>}</section></div>;
}
/** Full screens slide in between the resource bar and the navigation. */
export const Screen = ({ title, icon, children, extra, tabs, tab, onTab }) => <section className="screen" aria-label={title}><header><Icon n={icon} s={32} /><h2>{title}</h2><div className="grow" />{extra}</header>{tabs && <Tabs {...{ tabs, tab, onTab }} />}<div className="body">{children}</div></section>;
export const Tabs = ({ tabs, tab, onTab }) => <div className="tabs" role="tablist">{tabs.map(([id, label, dot]) => <button type="button" role="tab" aria-selected={tab === id} key={id} className={tab === id ? 'on' : ''} onClick={() => { play('click'); onTab(id); }}>{label}{dot ? <em>{dot}</em> : null}</button>)}</div>;
export function Tip({ children, label = 'What is this?' }) { const [o, set] = useState(false); useEffect(() => { if (!o) return; const f = () => set(false); const t = setTimeout(() => addEventListener('pointerdown', f, { once: true }), 0); return () => { clearTimeout(t); removeEventListener('pointerdown', f); }; }, [o]); return <span className="tip"><button type="button" aria-label={label} aria-expanded={o} onClick={() => set(!o)}>?</button>{o && <span role="tooltip">{children}</span>}</span>; }
export const Stat = ({ icon, label, v, to }) => <div className="stat"><Icon n={icon} s={24} /><span>{label}</span><b>{v}{to !== undefined && to !== v && <em>{to}</em>}</b></div>;
