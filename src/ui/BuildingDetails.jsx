import React, { useState } from 'react';
import * as G from '../game/store.js';
import * as R from '../game/rules.js';
import { BUILDINGS, CLASS, MAX_LEVEL, RES_NAME, UNITS } from '../game/config.js';
import { Bar, Btn, clock, Cost, Icon, Modal, num, short, Tabs, Tip, useGame, useUI } from './kit.jsx';
import { buildingThumb, unitThumb } from '../gfx/thumbs.js';

const pct = (v) => `${Math.round(v * 10) / 10}%`;
/** What a building does at a given level, as label/value rows. */
function effects(s, b, l) {
  const d = BUILDINGS[b.type]; if (l < 1) return [];
  if (d.makes) return [[d.makes, 'Production per minute', num(R.rateAt(s, b.type, l))], ['crate', 'Holds before collection', num(R.rateAt(s, b.type, l) * R.holdMinutes)]];
  if (d.trains) return [['army', 'Recruits arrive at level', R.recruitLevel(l)], ['up', 'Unit types available', d.trains.filter((t) => UNITS[t].at <= l).length]];
  return { hq: [['up', 'Highest building level', l], ['army', 'Highest unit level', Math.min(10, l + 2)], ['march', 'Units per march', Math.min(12, 5 + Math.floor(l / 3) + R.bonus(s, 'squad'))], ['zoom', 'World scan range', `${Math.round((15 + l * 4.2) * 10)} km`]], training: [['army', 'Extra army space', l * 2]], lab: [['research', 'Technology tier', l]], hospital: [['repair', 'Recovery speed', pct((0.4 + l * 0.3) * 100)]], warehouse: [['crate', 'Storage bonus', pct(l * 22)]], tower: [['atk', 'Damage per shot', num(34 * Math.pow(1.46, l - 1))], ['hp', 'Health', num(420 * Math.pow(1.46, l - 1))]] }[b.type] || [];
}
export function BuildingDetails({ id, tab: first, onClose }) {
  const s = useGame(), ui = useUI(), b = s.buildings.find((q) => q.id === id), [tab, setTab] = useState(first || 'info'); if (!b) return null;
  const d = BUILDINGS[b.type], t = G.now(), to = b.level + 1, max = b.level >= MAX_LEVEL, cost = R.buildCost(s, b.type, to), needs = R.upgradeNeeds(s, b), bad = needs.find((n) => !n.ok), a = effects(s, b, b.level), z = max ? [] : effects(s, b, to), have = Math.floor(R.pending(s, b, t)), ref = { kind: 'build', id };
  const why = bad ? `Requires ${bad.text}` : R.missing(s, cost).length ? `Not enough ${R.missing(s, cost).map((k) => RES_NAME[k].toLowerCase()).join(' and ')}` : null;
  const crew = R.busyCrews(s) >= R.crews(s);
  return <Modal title={d.name} onClose={onClose} tone="dock">
    {d.trains && b.level > 0 && <Tabs tabs={[['info', 'Overview'], ['train', 'Recruit']]} tab={tab} onTab={setTab} />}
    {tab === 'train' ? <Recruit b={b} /> : <>
      <div className="b-head"><div className="b-pic"><img src={buildingThumb(b.type, b.level)} alt="" /><b>Level {b.level}</b></div><div><p>{d.desc}</p></div></div>
      {d.makes && b.level > 0 && !b.end && <div className="hold"><Bar v={have / (R.rateAt(s, b.type, b.level) * R.holdMinutes)} tone="gold">{num(have)} waiting</Bar><Btn size="sm" tone="blue" icon={d.makes} sound="" why={have < 1 && 'Nothing to collect yet'} onClick={() => ui.collect(id)}>Collect</Btn></div>}
      <div className="fx">{(a.length ? a : z).map(([i, l, v], k) => <div className="stat" key={l}><Icon n={i} s={24} /><span>{l}</span><b>{v}{a.length > 0 && z[k] && String(z[k][2]) !== String(v) && <em>{z[k][2]}</em>}</b></div>)}</div>
      {b.end ? <div className="work"><div className="row"><strong>{b.level ? `Upgrading to level ${to}` : 'Under construction'}</strong><b>{clock(b.end - t)}</b></div><Bar v={(t - b.start) / (b.end - b.start)} tone="gold" /><div className="row gap"><Btn tone="blue" icon="alliance" onClick={() => (s.ally ? G.askHelp() : ui.goto('alliance'))} why={s.ally && b.helped ? 'Your alliance is already helping' : null}>{s.ally ? 'Ask for help' : 'Join an alliance for help'}</Btn><Btn tone="go" icon="speed5" onClick={() => ui.open('speed', { ref, title: d.name })}>Speed up</Btn></div></div>
        : max ? <p className="note">This building is at its highest level.</p> : <><h3>To reach level {to}</h3><ul className="needs">{needs.map((n) => <li key={n.text} className={n.ok ? 'ok' : 'no'}><Icon n={n.ok ? 'check' : 'no'} s={20} />{n.text}{!n.ok && <button type="button" onClick={() => { const q = R.b1(s, n.type) || s.buildings.find((x) => x.type === n.type); onClose(); q ? ui.building(q.id) : ui.open('build', { type: n.type }); }}>Go there</button>}</li>)}</ul><Cost cost={cost} /><div className="row gap end">{<Btn tone="blue" icon="move" onClick={() => ui.place(b.type, b.id)} why={b.type === 'hq' && 'Your Headquarters is the anchor of the base and stays put'}>Move</Btn>}<Btn tone="go" size="lg" icon="up" sound="" why={why || (crew && 'All construction crews are busy')} sub={clock(R.buildTime(s, b.type, to) * 1000)} onClick={() => { if (G.upgrade(id).ok) onClose(); }}>Upgrade</Btn></div></>}
      {b.type === 'lab' && b.level > 0 && <Btn tone="blue" icon="research" onClick={() => { onClose(); ui.goto('research'); }}>Open research</Btn>}
      {b.type === 'tower' && <p className="note">Towers fight beside your army when raiders land. <button type="button" className="link" onClick={() => ui.open('raid')}>See the next raid</button></p>}
    </>}
  </Modal>;
}
export function Recruit({ b }) {
  const s = useGame(), ui = useUI(), d = BUILDINGS[b.type], lv = R.recruitLevel(b.level), [n, setN] = useState(1), q = s.train[b.id], t = G.now(), cap = R.fieldCap(s);
  return <><div className="row"><span className="muted">Army space <Tip>Units park on the muster field. Merging frees space; the Training Grounds add more.</Tip></span><b className={s.units.length >= cap ? 'bad' : ''}>{s.units.length}/{cap}</b></div>
    {q && <div className="work"><div className="row"><strong>{UNITS[q.type].name} level {q.level}, {q.n} left</strong><b>{clock(G.timeLeft({ kind: 'train', id: b.id }))}</b></div><Bar v={(t - q.start) / (q.end - q.start)} tone="gold" /><Btn tone="go" size="sm" icon="speed5" onClick={() => ui.open('speed', { ref: { kind: 'train', id: b.id }, title: `Training ${UNITS[q.type].name}` })}>Speed up</Btn></div>}
    <div className="row"><span className="muted">Units per order</span><div className="step"><button type="button" aria-label="Fewer" onClick={() => setN(Math.max(1, n - 1))}>−</button><b>{n}</b><button type="button" aria-label="More" onClick={() => setN(Math.min(10, n + 1))}>+</button></div></div>
    <div className="recruits">{d.trains.map((k) => { const u = UNITS[k], lock = b.level < u.at, st = R.unitStats(s, k, lv), c = R.recruitCost(s, k, lv); return <article key={k} className={lock ? 'locked' : ''}><div className="u-pic"><img src={unitThumb(k, lv)} alt="" /><b>{lv}</b></div><div><h3>{u.name}<Icon n={u.cls} s={20} /></h3><p>{u.desc}</p><div className="mini"><span><Icon n="atk" s={16} />{st.atk}</span><span><Icon n="hp" s={16} />{st.hp}</span><span><Icon n="def" s={16} />{st.def}</span><span title={`Strong against ${CLASS[CLASS[u.cls].beats].name}`}>beats <Icon n={CLASS[u.cls].beats} s={16} /></span></div>{lock ? <div className="lockline"><Icon n="lock" s={18} />{d.name} level {u.at}</div> : <Cost cost={c} times={n} />}</div>{!lock && <Btn tone="go" sound="" sub={clock(R.recruitTime(s, k, lv) * n * 1000)} onClick={() => G.recruit(k, n)}>Recruit</Btn>}</article>; })}</div></>;
}
export function BuildMenu({ type, onClose }) {
  const s = useGame(), ui = useUI();
  const list = Object.entries(BUILDINGS).filter(([k]) => k !== 'hq').map(([k, d]) => { const have = s.buildings.filter((b) => b.type === k).length, lim = R.buildLimit(s, k); return { k, d, have, lim, open: have < lim }; }).sort((a, b) => (b.k === type) - (a.k === type) || b.open - a.open || a.d.unlock - b.d.unlock);
  return <Modal title="Build" icon="build" onClose={onClose} wide><p className="muted">Crews free: {R.crews(s) - R.busyCrews(s)} of {R.crews(s)}</p><div className="cards">{list.map(({ k, d, have, lim, open }) => { const c = R.buildCost(s, k, 1), nextHq = !open && [...Array(15)].map((_, i) => i + 1).find((h) => h >= d.unlock && d.count(h) > have), m = R.missing(s, c); return <article key={k} className={`card ${open || !nextHq ? '' : 'locked'} ${k === type ? 'pick' : ''}`}><img src={buildingThumb(k, 1)} alt="" /><h3>{d.name}</h3><p>{d.desc}</p>{open ? <><Cost cost={c} /><Btn tone="go" size="sm" why={m.length ? `Not enough ${m.join(' and ')}` : R.busyCrews(s) >= R.crews(s) ? 'All construction crews are busy' : null} sub={clock(R.buildTime(s, k, 1) * 1000)} onClick={() => { onClose(); ui.place(k); }}>Place</Btn></> : <div className="lockline"><Icon n={nextHq ? 'lock' : 'check'} s={18} />{nextHq ? `Headquarters level ${nextHq}` : (lim === 1 ? 'Built' : `All ${lim} built`)}</div>}</article>; })}</div></Modal>;
}
