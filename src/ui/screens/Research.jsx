import React, { useState } from 'react';
import * as G from '../../game/store.js';
import * as R from '../../game/rules.js';
import { RESEARCH, RESEARCH_CATS } from '../../game/config.js';
import { Bar, Btn, clock, Cost, Icon, Modal, Screen, useGame, useUI } from '../kit.jsx';
const ICONS = { attack: 'atk', defense: 'def', health: 'hp', production: 'crate', construction: 'build', training: 'army', marching: 'march' };
/** Seven branches side by side; each node hangs from the one it depends on. */
export function ResearchScreen() {
  const s = useGame(), ui = useUI(), [pick, setPick] = useState(null), lab = R.lvl(s, 'lab'), t = G.now(), cur = s.study && RESEARCH.find((r) => r.id === s.study.id);
  return <Screen title="Research" icon="research" extra={<span className="pill">Lab level {lab}</span>}>
    {!lab ? <div className="empty"><Icon n="research" s={64} /><p>Build a Research Laboratory to start studying.</p><Btn onClick={() => { ui.goto('base'); ui.open('build', { type: 'lab' }); }}>Build one</Btn></div> : <>
      {cur ? <div className="work"><div className="row"><strong>{cur.name} level {(s.research[cur.id] || 0) + 1}</strong><b>{clock(s.study.end - t)}</b></div><Bar v={(t - s.study.start) / (s.study.end - s.study.start)} tone="gold" /><div className="row gap">{s.ally && <Btn size="sm" tone="blue" icon="alliance" why={s.study.helped && 'Your alliance is already helping'} onClick={() => G.askHelp()}>Ask for help</Btn>}<Btn size="sm" tone="go" icon="speed5" onClick={() => ui.open('speed', { ref: { kind: 'study' }, title: cur.name })}>Speed up</Btn></div></div> : <p className="muted">Your laboratory is idle. Pick a technology.</p>}
      <div className="tree">{Object.entries(RESEARCH_CATS).map(([c, name]) => <div className="branch" key={c}><h3><Icon n={ICONS[c]} s={24} />{name}</h3>{RESEARCH.filter((r) => r.cat === c).map((r) => { const l = s.research[r.id] || 0, open = R.techNeeds(s, r).every((n) => n.ok); return <button type="button" key={r.id} className={`tech ${open ? '' : 'locked'} ${l >= r.max ? 'max' : ''} ${s.study?.id === r.id ? 'busy' : ''}`} onClick={() => setPick(r.id)}><Icon n={open ? ICONS[c] : 'lock'} s={34} /><strong>{r.name}</strong><small>{l ? `+${l * r.per}${r.unit}` : open ? 'Not studied' : `Lab ${r.lab}`}</small><Bar v={l / r.max} tone="go">{l}/{r.max}</Bar></button>; })}</div>)}</div></>}
    {pick && <Tech r={RESEARCH.find((r) => r.id === pick)} onClose={() => setPick(null)} />}
  </Screen>;
}
function Tech({ r, onClose }) {
  const s = useGame(), l = s.research[r.id] || 0, max = l >= r.max, needs = R.techNeeds(s, r), cost = R.techCost(r, l + 1), bad = needs.find((n) => !n.ok), m = R.missing(s, cost), less = ['build', 'buildCost', 'train', 'trainCost'].includes(r.gives[0]) ? '−' : '+';
  return <Modal title={r.name} icon={ICONS[r.cat]} onClose={onClose}><p>{r.desc}</p><div className="stat"><Icon n="up" s={24} /><span>Bonus at level {l}</span><b>{less}{l * r.per}{r.unit}{!max && <em>{less}{(l + 1) * r.per}{r.unit}</em>}</b></div><Bar v={l / r.max}>Level {l} of {r.max}</Bar>{max ? <p className="note">Fully researched.</p> : <><ul className="needs">{needs.map((n) => <li key={n.text} className={n.ok ? 'ok' : 'no'}><Icon n={n.ok ? 'check' : 'no'} s={20} />{n.text}</li>)}</ul><Cost cost={cost} /><div className="row end"><Btn size="lg" tone="go" icon="research" sound="" sub={clock(R.techTime(r, l + 1) * 1000)} why={bad ? `Requires ${bad.text}` : s.study ? 'The laboratory is already busy' : m.length ? `Not enough ${m.join(' and ')}` : null} onClick={() => { if (G.study(r.id).ok) onClose(); }}>Research</Btn></div></>}</Modal>;
}
