// apps/web/src/components/marketing/LiveBoard.js
'use client';

import { CalendarDays, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/*
 * The hero: a board that works by itself. Three people take turns: one finishes a task,
 * one starts the next, one adds a new one. Done keeps the last three. It loops forever,
 * pauses when it is off screen, and stands still for people who prefer reduced motion.
 */

// Everything is laid out in a fixed 640 × 400 space and scaled to fit.
const W = 640;
const GAP = 12;
const COL_W = (W - GAP * 2) / 3;
const HEAD = 34;
const CARD_H = 78;
const CARD_GAP = 10;
const H = HEAD + 4 * (CARD_H + CARD_GAP);

const COLUMNS = [
  { id: 'todo', name: 'To do', dot: '#8a84bd' },
  { id: 'doing', name: 'In progress', dot: '#ffb547' },
  { id: 'done', name: 'Done', dot: '#4ade80' },
];

const PEOPLE = {
  ida: { name: 'Ida', color: '#9d93ff', home: { x: 560, y: 300 } },
  jonas: { name: 'Jonas', color: '#5eead4', home: { x: 330, y: 330 } },
  sara: { name: 'Sara', color: '#ffb547', home: { x: 120, y: 350 } },
};

const START = [
  {
    id: 'c1',
    key: 'WEB-24',
    title: 'Write the pricing page',
    col: 'todo',
    who: 'sara',
    due: 'Fri',
  },
  { id: 'c2', key: 'APP-9', title: 'Dark mode on iOS', col: 'todo', who: 'jonas' },
  { id: 'c3', key: 'WEB-27', title: 'Empty state for the inbox', col: 'todo', who: 'ida' },
  {
    id: 'c4',
    key: 'WEB-21',
    title: 'Drag tasks between projects',
    col: 'doing',
    who: 'ida',
    due: 'Today',
  },
  { id: 'c5', key: 'APP-7', title: 'Push for new comments', col: 'doing', who: 'jonas' },
  { id: 'c6', key: 'WEB-18', title: 'Invite links with roles', col: 'done', who: 'sara' },
  { id: 'c7', key: 'WEB-15', title: 'Activity timeline', col: 'done', who: 'ida' },
];

const NEW_TASKS = [
  ['Onboarding checklist', 'jonas'],
  ['Weekly digest email', 'ida'],
  ['Keyboard shortcuts', 'sara'],
  ['Export a board as CSV', 'jonas'],
  ['Calendar view', 'ida'],
  ['Faster search', 'sara'],
];

const ROTATION = ['ida', 'jonas', 'sara'];

function cardPos(cards, card) {
  const colIndex = COLUMNS.findIndex((c) => c.id === card.col);
  const row = cards.filter((c) => c.col === card.col && !c.leaving).indexOf(card);
  return { x: colIndex * (COL_W + GAP), y: HEAD + Math.max(row, 0) * (CARD_H + CARD_GAP) };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

export function LiveBoard() {
  const wrap = useRef(null);
  const [scale, setScale] = useState(1);
  const [cards, setCards] = useState(START);
  const [cursors, setCursors] = useState(() =>
    Object.fromEntries(
      Object.entries(PEOPLE).map(([id, p]) => [id, { ...p.home, grab: false, speed: 0 }]),
    ),
  );
  const [lifted, setLifted] = useState(null);
  const reduced = useReducedMotion();
  const visible = useRef(true);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  // Scale the fixed layout to the available width.
  useEffect(() => {
    const el = wrap.current;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / W));
    ro.observe(el);
    const io = new IntersectionObserver(([entry]) => {
      visible.current = entry.isIntersecting;
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (reduced) return undefined;
    let alive = true;
    let turn = 0;
    let next = 0;
    let serial = 31;

    const moveCursor = (who, x, y, speed) =>
      setCursors((c) => ({ ...c, [who]: { ...c[who], x, y, speed } }));
    const grab = (who, on) => setCursors((c) => ({ ...c, [who]: { ...c[who], grab: on } }));

    // Wait while the board is off screen or the tab is hidden.
    const ready = async () => {
      while (alive && (!visible.current || document.hidden)) await sleep(400);
      return alive;
    };

    async function move(who, id, toCol, toFront) {
      const card = cardsRef.current.find((c) => c.id === id);
      if (!card) return;
      const from = cardPos(cardsRef.current, card);
      moveCursor(who, from.x + COL_W * 0.62, from.y + 30, 700);
      await sleep(760);
      grab(who, true);
      setLifted(id);
      await sleep(220);

      const rest = cardsRef.current.filter((c) => c.id !== id);
      const moved = { ...card, col: toCol };
      if (toFront) {
        const at = rest.findIndex((c) => c.col === toCol);
        rest.splice(at === -1 ? rest.length : at, 0, moved);
      } else {
        rest.push(moved);
      }
      cardsRef.current = rest;
      setCards(rest);
      const to = cardPos(rest, moved);
      moveCursor(who, to.x + COL_W * 0.62, to.y + 30, 820);
      await sleep(880);
      grab(who, false);
      setLifted(null);
      await sleep(260);
      moveCursor(who, PEOPLE[who].home.x, PEOPLE[who].home.y, 900);
    }

    async function create(who) {
      moveCursor(who, COL_W - 16, 14, 700);
      await sleep(760);
      grab(who, true);
      await sleep(160);
      grab(who, false);
      const [title, assignee] = NEW_TASKS[next++ % NEW_TASKS.length];
      const id = `n${serial}`;
      const fresh = {
        id,
        key: `WEB-${serial++}`,
        title,
        col: 'todo',
        who: assignee,
        entering: true,
      };
      setCards((list) => [...list, fresh]);
      await sleep(40);
      setCards((list) => list.map((c) => (c.id === id ? { ...c, entering: false } : c)));
      await sleep(500);
      moveCursor(who, PEOPLE[who].home.x, PEOPLE[who].home.y, 900);
    }

    async function trimDone() {
      const done = cardsRef.current.filter((c) => c.col === 'done' && !c.leaving);
      if (done.length <= 3) return;
      const oldest = done.at(-1).id;
      setCards((list) => list.map((c) => (c.id === oldest ? { ...c, leaving: true } : c)));
      await sleep(450);
      setCards((list) => list.filter((c) => c.id !== oldest));
    }

    (async () => {
      await sleep(1400);
      while (alive) {
        if (!(await ready())) return;
        const who = ROTATION[turn % ROTATION.length];
        const step = turn % 3;
        turn += 1;
        const list = cardsRef.current;
        if (step === 0) {
          const doing = list.find((c) => c.col === 'doing');
          if (doing) await move(who, doing.id, 'done', true);
          await trimDone();
        } else if (step === 1) {
          const todo = list.find((c) => c.col === 'todo');
          if (todo) await move(who, todo.id, 'doing', false);
        } else {
          await create(who);
        }
        await sleep(900);
      }
    })();

    return () => {
      alive = false;
    };
  }, [reduced]);

  return (
    <div ref={wrap} className="relative w-full min-w-[540px]" style={{ height: H * scale }}>
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: W, height: H, transform: `scale(${scale})` }}
      >
        {COLUMNS.map((col, i) => {
          const count = cards.filter((c) => c.col === col.id && !c.leaving).length;
          return (
            <div
              key={col.id}
              className="absolute top-0 flex h-[26px] items-center gap-2 px-1 text-[13px] font-medium text-haze"
              style={{ left: i * (COL_W + GAP), width: COL_W }}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: col.dot }} />
              {col.name}
              <span className="tabular-nums text-haze-dim">{count}</span>
              {col.id === 'todo' && <Plus className="ml-auto h-4 w-4 text-haze-dim" />}
            </div>
          );
        })}

        {cards.map((card) => {
          const { x, y } = cardPos(cards, card);
          const up = lifted === card.id;
          const person = PEOPLE[card.who];
          return (
            <div
              key={card.id}
              className="absolute left-0 top-0"
              style={{
                width: COL_W,
                height: CARD_H,
                transform: `translate(${x}px, ${y}px)`,
                transition: 'transform 820ms cubic-bezier(.22,.8,.25,1), opacity 420ms ease',
                opacity: card.entering || card.leaving ? 0 : 1,
                zIndex: up ? 20 : 1,
              }}
            >
              <div
                className="flex h-full flex-col justify-between rounded-[11px] border px-3 py-2.5"
                style={{
                  background: up ? '#2a2560' : '#1d1944',
                  borderColor: up ? 'rgba(157,147,255,.7)' : 'rgba(185,180,230,.10)',
                  transform: up ? 'scale(1.04) rotate(-1.6deg)' : 'none',
                  boxShadow: up
                    ? '0 22px 40px -12px rgba(0,0,0,.65)'
                    : '0 1px 0 rgba(255,255,255,.03) inset',
                  transition: 'transform 200ms ease, box-shadow 200ms ease, background 200ms ease',
                }}
              >
                <p
                  className={
                    card.col === 'done'
                      ? 'text-[13px] font-medium leading-snug text-haze-dim line-through decoration-haze-dim/60'
                      : 'text-[13px] font-medium leading-snug text-paper'
                  }
                >
                  {card.title}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-haze-dim">
                  <span className="font-mono">{card.key}</span>
                  {card.due && card.col !== 'done' && (
                    <span
                      className="flex items-center gap-1"
                      style={{ color: card.due === 'Today' ? '#ffb547' : undefined }}
                    >
                      <CalendarDays className="h-3 w-3" /> {card.due}
                    </span>
                  )}
                  <span
                    className="ml-auto flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-night-950"
                    style={{ background: person.color }}
                  >
                    {person.name[0]}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {!reduced &&
          Object.entries(cursors).map(([id, c]) => (
            <div
              key={id}
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 z-30"
              style={{
                transform: `translate(${c.x}px, ${c.y}px)`,
                transition: `transform ${c.speed}ms cubic-bezier(.22,.8,.25,1)`,
              }}
            >
              <svg
                width="18"
                height="20"
                viewBox="0 0 18 20"
                style={{
                  transform: c.grab ? 'scale(.86)' : 'none',
                  transition: 'transform 120ms ease',
                  filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.5))',
                }}
              >
                <path
                  d="M1 1l15 7.2-6.6 1.9L6.3 17z"
                  fill={PEOPLE[id].color}
                  stroke="#0d0b1f"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
              </svg>
              <span
                className="ml-3 -mt-1 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-night-950"
                style={{ background: PEOPLE[id].color }}
              >
                {PEOPLE[id].name}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

export const LIVE_PEOPLE = PEOPLE;
