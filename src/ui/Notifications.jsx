import React from 'react';
import { Icon, Rewards } from './kit.jsx';
export const Notifications = ({ list }) => <div className="toasts" role="status" aria-live="polite">{list.map((t) => <div key={t.id} className={`toast ${t.tone || 'info'}`}><Icon n={t.icon || 'help'} s={30} /><div><strong>{t.title}</strong>{t.text && <p>{t.text}</p>}{t.reward && <Rewards r={t.reward} />}</div></div>)}</div>;
