import React from 'react';
import * as G from '../game/store.js';
import * as R from '../game/rules.js';
import { BUILDINGS, RES, RES_NAME, xpFor } from '../game/config.js';
import { CATS, claimable } from '../game/missions.js';
import { siteById } from '../game/world.js';
import { Btn, clock, Icon, num, short, useGame, useUI } from './kit.jsx';
import { Portrait } from './Portrait.jsx';
import { play } from '../game/audio.js';

export function ResourceBar() {
  const s = useGame(), ui = useUI(), cap = R.capacity(s);
  return <div className="res">{RES.map((k) => { const full = s.res[k] >= cap; return <button type="button" key={k} data-res={k} className={`chip ${full ? 'full' : ''} ${ui.short.includes(k) ? 'short' : ''}`} onClick={() => ui.open('resource', { k })} aria-label={`${RES_NAME[k]} ${num(s.res[k])}`}><Icon n={k} s={28} /><b>{short(s.res[k])}</b>{full && <em>Full</em>}</button>; })}</div>;
}
export function TopBar() {
  const s = useGame(), ui = useUI(), v = R.vipLevel(s), mx = R.energyMax(s), xp = s.xp / xpFor(s.level);
  return <header className="top">
    <div className="top1">
      <button type="button" className="me" onClick={() => ui.open('profile')} aria-label="Commander profile"><span className="ava" style={{ '--xp': `${xp * 100}%` }}><i><Portrait id={s.avatar} size={46} /></i><b>{s.level}</b></span><span className="who"><strong>{s.name}</strong><span><Icon n="power" s={16} />{num(R.totalPower(s))}</span></span></button>
      <button type="button" className="vip" onClick={() => ui.open('vip')} aria-label={`VIP level ${v}`}><Icon n="vip" s={22} /><b>VIP {v}</b></button>
      <button type="button" data-res="energy" className={`chip slim ${ui.short.includes('energy') ? 'short' : ''}`} onClick={() => ui.open('resource', { k: 'energy' })} aria-label={`Energy ${s.energy} of ${mx}`}><Icon n="energy" s={24} /><b>{s.energy}</b></button>
      <button type="button" data-res="diamonds" className={`chip slim gem ${ui.short.includes('diamonds') ? 'short' : ''}`} onClick={() => ui.open('shop')} aria-label={`Diamonds ${s.diamonds}, open shop`}><Icon n="diamonds" s={24} /><b>{short(s.diamonds)}</b><u>+</u></button>
      <button type="button" className="gear" onClick={() => ui.open('settings')} aria-label="Settings"><Icon n="settings" s={30} /></button>
    </div>
    <ResourceBar />
  </header>;
}
const NAV = [['base', 'Base'], ['army', 'Army'], ['world', 'World'], ['missions', 'Missions'], ['alliance', 'Alliance']];
export function Nav() {
  const s = useGame(), ui = useUI(), dots = { missions: CATS.reduce((a, c) => a + claimable(s, c), 0), world: s.marches.filter((m) => m.phase === 'ready').length, alliance: s.ally ? s.ally.asks.filter((a) => a.at <= G.now()).length : 0 };
  return <nav className="nav" aria-label="Main">{NAV.map(([id, label]) => <button type="button" key={id} aria-current={ui.screen === id ? 'page' : undefined} className={ui.screen === id ? 'on' : ''} onClick={() => { play('click'); ui.goto(id); }}><Icon n={id} s={id === 'world' ? 44 : 36} /><span>{label}</span>{dots[id] ? <em>{dots[id]}</em> : null}</button>)}</nav>;
}
const Side = ({ icon, label, onClick, dot, hot, sub }) => <button type="button" className={`side ${hot ? 'hot' : ''}`} onClick={() => { play('click'); onClick(); }}><Icon n={icon} s={36} />{dot ? <em>{dot === true ? '' : dot}</em> : null}<span>{sub || label}</span></button>;
export function BaseHUD() {
  const s = useGame(), ui = useUI(), t = G.now(), left = s.raid.at - t, q = G.story(), jobs = s.buildings.filter((b) => b.end), n = R.crews(s);
  return <>
    <div className="rail left">
      {Array.from({ length: n }, (_, i) => { const b = jobs[i]; return <button type="button" key={i} className={`crew ${b ? 'busy' : ''}`} onClick={() => { play('click'); b ? ui.building(b.id) : ui.open('build'); }} aria-label={b ? `Crew working on ${BUILDINGS[b.type].name}` : 'Idle construction crew'}><Icon n="build" s={26} /><span>{b ? clock(b.end - t) : 'Idle'}</span></button>; })}
      {s.study && <button type="button" className="crew busy" onClick={() => ui.goto('research')}><Icon n="research" s={26} /><span>{clock(s.study.end - t)}</span></button>}
    </div>
    <div className="rail right">
      <Side icon="login" label="Daily gift" dot={G.loginReady()} onClick={() => ui.open('login')} />
      <Side icon="raid" label="Raid" hot={left <= 0} dot={left <= 0} sub={left > 0 ? clock(left) : 'Raid!'} onClick={() => ui.open('raid')} />
      <Side icon="bag" label="Bag" onClick={() => ui.open('bag')} />
      <Side icon="log" label="Reports" onClick={() => ui.open('history')} />
    </div>
    <div className="low"><StoryCard q={q} /><div className="lowbtns"><Side icon="research" label="Research" onClick={() => ui.goto('research')} /><Side icon="build" label="Build" onClick={() => ui.open('build')} /></div></div>
  </>;
}
export function StoryCard({ q }) { const ui = useUI(); if (!q) return <div />; return <button type="button" className={`story ${q.done ? 'done' : ''}`} onClick={() => { play(q.done ? 'claim' : 'click'); q.done ? G.claim('Story', q.id) : ui.follow(q.go); }}><Icon n={q.done ? 'check' : 'missions'} s={38} /><span><strong>{q.title}</strong><small>{q.done ? 'Done. Tap to collect your reward' : q.desc}</small></span><b>{q.done ? 'Collect' : `${short(q.have)}/${short(q.goal)}`}</b></button>; }
export function MarchList() {
  const s = useGame(), ui = useUI(), t = G.now(); if (!s.marches.length) return null;
  return <div className="marches">{s.marches.map((m) => { const q = siteById(m.site), l = { out: 'Marching to', gather: 'Gathering at', back: 'Returning from', ready: 'In position at' }[m.phase]; return <div key={m.id} className={m.phase}><button type="button" onClick={() => { play('click'); m.phase === 'ready' ? ui.fight(m.id) : ui.open('march', { id: m.id }); }}><Icon n={m.phase === 'ready' ? 'power' : m.kind === 'gather' ? 'crate' : 'march'} s={28} /><span><small>{l}</small><strong>{q.name}</strong></span><b>{m.phase === 'ready' ? 'Fight' : clock(m.t1 - t)}</b></button></div>; })}</div>;
}
export function WorldHUD() {
  const s = useGame(), ui = useUI();
  return <><div className="rail left"><div className="slots"><Icon n="march" s={22} /><b>{s.marches.length}/{R.marchMax(s)}</b></div><MarchList /></div><div className="rail right"><Side icon="base" label="My base" onClick={() => ui.stage.world.goHome()} /><Side icon="zoom" label="Zoom in" onClick={() => ui.zoom(0.75)} /><Side icon="world" label="Zoom out" onClick={() => ui.zoom(1.34)} /><Side icon="log" label="Reports" onClick={() => ui.open('history')} /></div></>;
}
