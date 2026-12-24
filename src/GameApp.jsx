import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as G from './game/store.js';
import * as R from './game/rules.js';
import { BUILDINGS, UNITS } from './game/config.js';
import { SITES, siteById, siteDist } from './game/world.js';
import { hush, play, setAudio } from './game/audio.js';
import { Stage } from './gfx/stage.js';
import { BaseScene } from './gfx/scenes/base.js';
import { RIVAL, warmWorld, WorldScene } from './gfx/scenes/world.js';
import { BattleScene, warmBattle } from './gfx/scenes/battle.js';
import { bindWhy, Btn, Icon, rewardList, short, UI, useGame } from './ui/kit.jsx';
import { BaseHUD, Nav, TopBar, WorldHUD } from './ui/MainHUD.jsx';
import { BuildingDetails, BuildMenu } from './ui/BuildingDetails.jsx';
import { ArmyScreen, UnitDetail } from './ui/screens/Army.jsx';
import { MissionScreen } from './ui/screens/Missions.jsx';
import { ResearchScreen } from './ui/screens/Research.jsx';
import { AllianceScreen } from './ui/screens/Alliance.jsx';
import { BattleBrief, BattleHUD, BattleResult, History, March, Raid, SiteInfo } from './ui/Battle.jsx';
import { Bag, Confirm, LevelUp, Login, Plot, Profile, ResourceInfo, Settings, Shop, Speed, Vip, Welcome } from './ui/Modals.jsx';
import { Notifications } from './ui/Notifications.jsx';
import { Title } from './ui/Title.jsx';

const MODALS = { build: BuildMenu, resource: ResourceInfo, shop: Shop, bag: Bag, login: Login, vip: Vip, profile: Profile, settings: Settings, history: History, raid: Raid, march: March, plot: Plot, welcome: Welcome, confirm: Confirm };
const away = G.load();

export function GameApp() {
  const s = useGame(), gl = useRef(), over = useRef(), stage = useRef({}), [ready, setReady] = useState(false), [broken, setBroken] = useState(false), [title, setTitle] = useState(true), [screen, setScreen] = useState('base'), [stack, setStack] = useState([]), [toasts, setToasts] = useState([]), [shortRes, setShort] = useState([]), [placing, setPlacing] = useState(null), [unit, setUnit] = useState(null), [dragging, setDragging] = useState(false), [fight, setFight] = useState(null), [result, setResult] = useState(null), [lvlup, setLvl] = useState([]), [wipe, setWipe] = useState(0), [epoch, setEpoch] = useState(0);
  const live = useRef({}); live.current = { screen, stack, fight, placing };

  const toast = useCallback((t) => { const id = Math.random(); setToasts((l) => [...l.filter((q) => q.title !== t.title).slice(-2), { ...t, id }]); setTimeout(() => setToasts((l) => l.filter((q) => q.id !== id)), 3000); }, []);
  const cover = useCallback((fn) => { setWipe((n) => n + 1); setTimeout(fn, 260); }, []);
  const api = useRef(null);
  if (!api.current) {
    const st = () => stage.current, put = (k, p) => setStack((l) => (l.at(-1)?.k === k && k !== 'confirm' ? [...l.slice(0, -1), { k, p, id: Math.random() }] : [...l, { k, p, id: Math.random() }])), pop = () => setStack((l) => l.slice(0, -1)), scene = (n) => { const x = st(); if (x.stage && x[n]) x.stage.use(x[n]); };
    const u = api.current = {
      get stage() { return stage.current; }, toast, open: (k, p = {}) => { if (k !== 'confirm') play('open'); put(k, p); }, close: pop, confirm: (p) => put('confirm', p), zoom: (f) => { const c = st().stage?.scene; if (c) { const d = c.cam.dist * f; c.focus(c.cam.target[0], c.cam.target[2], Math.min(c.max, Math.max(c.min, d))); } },
      goto: (n) => { setStack([]); setUnit(null); if (st().base) { st().base.sel = null; st().base.selUnit = null; } if (st().world) st().world.sel = null; const from = live.current.screen; const swap = (n === 'world') !== (from === 'world'); const go = () => { setScreen(n); scene(n === 'world' ? 'world' : 'base'); }; if (swap && (n === 'world' || from === 'world')) cover(go); else go(); },
      building: (id, tab) => { u.toBase(() => { const b = st().base; b.sel = id; b.focusBuilding(id); play('open'); setUnit(null); setStack([{ k: 'building', p: { id, tab }, id: Math.random() }]); }); },
      toBase: (fn) => { if (live.current.screen === 'world') cover(() => { setScreen('base'); scene('base'); fn(); }); else { setScreen('base'); fn(); } }, collect: (id) => G.collect(id),
      unit: (id) => { if (id) play('click'); setUnit(id); }, dragging: setDragging, ground: () => { setUnit(null); if (st().base) st().base.sel = null; if (st().world) st().world.sel = null; }, plot: (id) => u.open('plot', { id }),
      place: (type, id) => { u.toBase(() => { setStack([]); const b = st().base, cur = id && G.S.buildings.find((q) => q.id === id), spot = cur ? [cur.x, cur.z] : R.findSpot(G.S, type); if (!spot) { toast({ tone: 'bad', icon: 'land', title: 'No free land', text: 'Clear a plot of forest or move a building.' }); return; } b.sel = null; b.placing = { type, id, level: cur?.level, x: spot[0], z: spot[1] }; const [x, z] = R.cell(spot[0], spot[1], BUILDINGS[type].w); b.focus(x, z); setPlacing({ type, id }); }); }, placed: () => setPlacing((p) => ({ ...p })),
      endPlace: (ok) => { const b = st().base, p = b.placing; if (ok) { const r = p.id ? G.move(p.id, p.x, p.z) : G.construct(p.type, p.x, p.z); if (!r.ok) return; } b.placing = null; setPlacing(null); },
      site: (id) => { play('open'); st().world.sel = id; const q = siteById(id), d = st().world.cam.dist; st().world.focus(q.x + d * 0.1, q.z + d * 0.1, Math.min(d, 46)); put('site', { id }); }, homeSite: () => u.goto('base'), showSite: (id) => { const go = () => { const q = siteById(id); st().world.focus(q.x, q.z, st().world.home); st().world.sel = id; }; if (live.current.screen === 'world') go(); else { u.goto('world'); setTimeout(go, 320); } },
      fight: (id) => { play('open'); put('brief', { march: id }); }, battle: (ref) => { const b = G.openBattle(ref); b.shake = G.S.set.shake; if (b.kind === 'base') b.tint = RIVAL[siteById(G.S.marches.find((m) => m.id === ref.id).site).hue]; cover(() => { setStack([]); st().battle.start(b); st().stage.use(st().battle); st().battle.enter(st().stage.w, st().stage.h); setFight(b); }); },
      auto: (ref) => { const b = G.openBattle(ref); b.sim.finish(); setResult({ b, res: b.sim.over, out: G.settle(ref, b.sim.over) }); }, finished: (res) => { const b = st().battle.b; setResult({ b, res, out: G.settle(b.ref, res) }); }, skip: () => { const b = st().battle.b; b.sim.finish(); },
      leaveBattle: () => { const was = live.current.fight; setResult(null); if (was) cover(() => { setFight(null); const w = live.current.screen === 'world' && !was.ref.raid; if (!w) setScreen('base'); scene(w ? 'world' : 'base'); }); },
      follow: (go) => { const S = G.S; if (go.screen === 'base') { if (go.building) { const b = R.b1(S, go.building) || S.buildings.find((q) => q.type === go.building); if (b) { u.building(b.id, BUILDINGS[go.building].trains ? 'train' : undefined); return; } u.toBase(() => u.open('build', { type: go.building })); return; } if (go.build) { u.toBase(() => u.open('build', { type: go.build })); return; } u.goto('base'); } else if (go.screen === 'field') { u.goto('base'); setTimeout(() => st().base.focus(6.4, 6.4), 300); } else if (go.screen === 'raid') u.toBase(() => u.open('raid')); else if (go.screen === 'world') { const l = SITES.filter((q) => q.kind === go.find && siteDist(q) < R.revealRadius(S) && !G.siteGone(q.id) && !G.siteState(q.id).held).sort((a, b) => a.lv - b.lv); if (l[0]) u.showSite(l[0].id); else { u.goto('world'); toast({ tone: 'info', icon: 'zoom', title: 'None in range', text: 'Upgrade your Headquarters to scan further.' }); } } else u.goto(go.screen); },
      restart: () => { setStack([]); setTitle(true); st().base.bare = true; setScreen('base'); scene('base'); setUnit(null); }, setShort,
    };
  }
  const ui = useMemo(() => Object.assign(Object.create(api.current), { screen, short: shortRes }), [screen, shortRes]);

  useEffect(() => { // stage
    let t; try { const c = api.current, st = new Stage(gl.current, over.current, { quality: G.S.set.quality }), x = stage.current; x.stage = st; x.base = new BaseScene(c); x.base.bare = true; x.world = new WorldScene(c); x.battle = new BattleScene(c, play); if (live.current.fight) { setFight(null); } st.use(live.current.screen === 'world' ? x.world : x.base); let n = 0; st.onframe = () => { if (++n === 3) { setReady(true); st.onframe = null; t = setTimeout(() => { warmWorld(); t = setTimeout(warmBattle, 60); }, 350); // build the other two maps behind the title screen
      } }; globalThis.__fw = { stage: st, ui: c, G, R, x }; } catch (e) { console.error(e); setBroken(true); }
    const lost = (e) => { e.preventDefault(); }, back = () => setEpoch((n) => n + 1); gl.current?.addEventListener('webglcontextlost', lost); gl.current?.addEventListener('webglcontextrestored', back); return () => { clearTimeout(t); const x = stage.current; x.stage?.dispose(); x.base?.dispose(); x.world?.dispose(); };
  }, [epoch]);
  useEffect(() => { const i = setInterval(() => { G.tick(); G.refresh(); }, 500), j = setInterval(G.save, 2500), hide = () => { if (document.hidden) { G.save(true); hush(true); } else { G.tick(); hush(false); } }, bye = () => G.save(true); document.addEventListener('visibilitychange', hide); addEventListener('pagehide', bye); return () => { clearInterval(i); clearInterval(j); document.removeEventListener('visibilitychange', hide); removeEventListener('pagehide', bye); }; }, []);
  useEffect(() => { const k = (e) => { if (e.key !== 'Escape') return; const c = live.current; if (c.placing) api.current.endPlace(false); else if (c.stack.length) return; else setUnit(null); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  useEffect(() => { let timer; bindWhy((t) => toast({ tone: 'bad', icon: 'no', title: t })); return G.onFx((e) => { // one place turns game events into sound and notices
    const SND = { collect: 'collect', build: 'build', place: 'drop', drop: 'drop', built: 'built', merge: 'merge', enlist: 'enlist', march: 'march', win: 'win', lose: 'lose', learned: 'learned', levelup: 'levelup', deny: 'deny', speed: 'collect', plot: 'build', study: 'open' }; if (SND[e.k]) play(SND[e.k]);
    if (e.k === 'deny') { toast({ tone: 'bad', icon: e.short?.[0] || (e.crews ? 'build' : 'no'), title: e.text }); if (e.short) { setShort(e.short); clearTimeout(timer); timer = setTimeout(() => setShort([]), 1600); } }
    if (e.k === 'toast') toast(e); if (e.k === 'built') toast({ tone: 'good', icon: 'up', title: `${BUILDINGS[e.type].name} reached level ${e.level}` }); if (e.k === 'trained') toast({ tone: 'good', icon: 'army', title: `${UNITS[e.type].name} ready` }); if (e.k === 'learned') toast({ tone: 'gold', icon: 'research', title: `${e.name} level ${e.level} complete` }); if (e.k === 'arrived') toast({ tone: 'gold', icon: 'power', title: 'Your march is in position', text: 'Open the world map to fight.' }); if (e.k === 'home' && e.loot) toast({ tone: 'good', icon: Object.keys(e.loot)[0], title: 'Gatherers are home', text: rewardList(e.loot).map((r) => `+${short(r.n)} ${r.name.toLowerCase()}`).join(', ') }); if (e.k === 'healed') toast({ tone: 'good', icon: 'repair', title: 'A unit has recovered' }); if (e.k === 'reward') toast({ tone: 'gold', icon: 'crate', title: 'Reward collected', reward: e.reward }); if (e.k === 'plot') toast({ tone: 'good', icon: 'land', title: `${e.name} is ready to build on` }); if (e.k === 'levelup') setLvl((l) => [...l, e]); if (e.k === 'setting') { setAudio(G.S.set); if (e.key === 'quality' && stage.current.stage) stage.current.stage.quality = e.value; }
  }); }, []);

  const enter = () => { G.start(); setAudio(G.S.set); play('open'); setTitle(false); const b = stage.current.base; if (b) b.bare = false; if (b) b.focus(2.4, 2.7, b.home); if (away > 120000 && G.S.seen) setTimeout(() => api.current.open('welcome', { away }), 500); else if (!G.S.seen) toast({ tone: 'gold', icon: 'base', title: `Welcome to your base, ${G.S.name}`, text: 'Follow the mission card to get started.' }); };
  const close = (k) => { api.current.close(); const x = stage.current; if (k === 'building') x.base.sel = null; if (k === 'site') x.world.sel = null; }, picked = unit && s.units.find((u) => u.id === unit), sc = screen === 'world' || screen === 'base', quiet = placing || dragging;
  return <UI.Provider value={ui}><div className={`game ${fight ? 'fighting' : ''}`}>
    <canvas key={`g${epoch}`} ref={gl} className="gl" aria-hidden="true" /><canvas key={`o${epoch}`} ref={over} className="over" aria-label={fight ? 'Battlefield' : screen === 'world' ? 'World map' : 'Your military base'} />
    {broken && <div className="broken"><h2>Steelgarrison needs WebGL 2</h2><p>Your browser has 3D graphics turned off or is out of date. Turn on hardware acceleration, or open the game in a current version of Chrome, Edge, Safari or Firefox.</p></div>}
    {!ready && !broken && <div className="loading"><div className="spin" /><p>Preparing your base</p></div>}
    {ready && title && <Title onEnter={enter} again={!!G.S.started} />}
    {ready && !title && !fight && <><TopBar />{screen === 'base' && !quiet && !picked && <BaseHUD />}{screen === 'world' && <WorldHUD />}{!sc && <div className="screens">{{ army: <ArmyScreen />, missions: <MissionScreen />, research: <ResearchScreen />, alliance: <AllianceScreen /> }[screen]}</div>}
      {screen === 'base' && picked && !quiet && <div className="unitbar"><button type="button" className="x" aria-label="Close" onClick={() => { setUnit(null); stage.current.base.selUnit = null; }}><i /></button><UnitDetail u={picked} onGone={() => setUnit(null)} /></div>}
      {placing ? <div className="placebar"><p><strong>{BUILDINGS[placing.type].name}</strong>Drag it to a green spot</p><Btn tone="red" onClick={() => api.current.endPlace(false)}>Cancel</Btn><Btn tone="go" sound="" why={stage.current.base?.placing && !R.canPlace(s, placing.type, stage.current.base.placing.x, stage.current.base.placing.z, placing.id) && 'Something is in the way'} onClick={() => api.current.endPlace(true)}>{placing.id ? 'Move here' : 'Build here'}</Btn></div> : <Nav />}</>}
    {fight && !result && <BattleHUD b={fight} scene={stage.current.battle} onSkip={api.current.skip} />}
    {stack.map(({ k, p, id }) => { const M = MODALS[k], done = () => close(k); if (k === 'building') return <BuildingDetails key={id} {...p} onClose={done} />; if (k === 'site') return <SiteInfo key={id} {...p} onClose={done} />; if (k === 'brief') return <BattleBrief key={id} {...p} onClose={done} />; if (k === 'speed') return <Speed key={id} ref_={p.ref} title={p.title} onClose={done} />; return <M key={id} {...p} onClose={done} />; })}
    {result && <BattleResult {...result} onClose={() => api.current.leaveBattle()} />}{!result && !fight && !title && lvlup[0] && <LevelUp {...lvlup[0]} onClose={() => setLvl((l) => l.slice(1))} />}
    <Notifications list={toasts} />{wipe > 0 && <div className="wipe" key={wipe} />}
  </div></UI.Provider>;
}
