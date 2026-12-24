import React, { useState } from 'react';
import * as G from '../../game/store.js';
import { CATS, claimable, DAILY, missionList, STORY } from '../../game/missions.js';
import { Bar, Btn, Icon, Rewards, Screen, short, useGame, useUI } from '../kit.jsx';
const ICONS = { Story: 'missions', Daily: 'login', Building: 'build', Army: 'army', Combat: 'power', Resource: 'crate' };
export function MissionScreen() {
  const s = useGame(), ui = useUI(), [cat, setCat] = useState(() => CATS.find((c) => claimable(G.S, c)) || 'Story'), list = missionList(s, cat).sort((a, b) => b.done - a.done || a.claimed - b.claimed), done = G.storyIndex() < 0 ? STORY.length : G.storyIndex();
  return <Screen title="Missions" icon="missions" tabs={CATS.map((c) => [c, c, claimable(s, c)])} tab={cat} onTab={setCat} extra={cat === 'Story' ? <span className="pill">{done}/{STORY.length}</span> : cat === 'Daily' ? <span className="pill">{Object.keys(s.daily.claimed).length}/{DAILY.length}</span> : null}>
    {cat === 'Daily' && <p className="muted">These reset at midnight. Each one also earns VIP points.</p>}
    <div className="list">{list.map((q) => <article key={q.id} className={`mission ${q.done ? 'done' : ''} ${q.claimed ? 'claimed' : ''} ${q.locked ? 'locked' : ''}`}><Icon n={q.claimed ? 'check' : q.locked ? 'lock' : ICONS[cat]} s={42} /><div><h3>{q.title}{q.tiers && <small>Stage {q.tier} of {q.tiers}</small>}</h3><p>{q.desc}</p><Bar v={q.have / q.goal} tone={q.done || q.claimed ? 'go' : 'gold'}>{short(q.have)} / {short(q.goal)}</Bar><Rewards r={q.reward} /></div><div className="act">{q.claimed ? <span className="ok">Collected</span> : q.done ? <Btn tone="go" sound="claim" onClick={() => G.claim(cat, q.id)}>Collect</Btn> : q.locked ? <span className="muted">Up next</span> : <Btn tone="blue" size="sm" onClick={() => ui.follow(q.go)}>Go</Btn>}</div></article>)}</div>{!list.length && <p className="note">You have finished the whole story. Rival bases rebuild over time, so there is always another fight.</p>}
  </Screen>;
}
