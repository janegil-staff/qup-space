// apps/web/src/components/CommandPalette.js
'use client';

import clsx from 'clsx';
import {
  ArrowRight,
  Bell,
  CornerDownLeft,
  FolderKanban,
  Home,
  Plus,
  Search,
  UserRound,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from './ui/Avatar';
import { PriorityIcon } from './ui/Priority';
import { Spinner } from './ui/Spinner';
import { useProjects, useSearch, useWorkspace } from '@/lib/queries';

/** "⌘K" on Apple devices, "Ctrl K" elsewhere. Starts as ⌘K so server and client render the same. */
export function useShortcutLabel() {
  const [label, setLabel] = useState('⌘K');
  useEffect(() => {
    const apple = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    if (!apple) setLabel('Ctrl K');
  }, []);
  return label;
}

/**
 * Opens the palette with ⌘K / Ctrl+K anywhere, or "/" when you're not typing in a field.
 * Pressing ⌘K again closes it.
 */
export function usePaletteShortcut(setOpen) {
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      const t = e.target;
      const typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setOpen]);
}

/** Wait until typing pauses before searching. */
function useDebounced(value, ms) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** Bold the first part of `text` that matches `query`. */
function Highlight({ text, query }) {
  const q = query.trim();
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-semibold text-fg">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

const matches = (label, q) => !q || label.toLowerCase().includes(q.trim().toLowerCase());

export function CommandPalette({ workspaceId, open, onClose, onCreateProject }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();
  const q = useDebounced(query.trim(), 120);
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: projects = [] } = useProjects(workspaceId);
  const { data: results, isFetching } = useSearch(open ? workspaceId : null, q);
  const base = `/w/${workspaceId}`;
  const canCreate = workspace && workspace.role !== 'guest';

  // Fresh start every time it opens.
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const go = (href) => {
    onClose();
    router.push(href);
  };

  // Everything the palette can show, grouped. Built from the search results when there's a
  // query, otherwise from quick navigation.
  const groups = useMemo(() => {
    const actions = [
      { id: 'go-home', icon: Home, title: 'Go to Home', run: () => go(base) },
      { id: 'go-inbox', icon: Bell, title: 'Go to Inbox', run: () => go(`${base}/inbox`) },
      { id: 'go-members', icon: Users, title: 'Go to Members', run: () => go(`${base}/members`) },
      {
        id: 'go-account',
        icon: UserRound,
        title: 'Account settings',
        run: () => go(`${base}/account`),
      },
      ...(canCreate
        ? [
            {
              id: 'new-project',
              icon: Plus,
              title: 'New project',
              run: () => {
                onClose();
                onCreateProject();
              },
            },
          ]
        : []),
    ].filter((a) => matches(a.title, query));

    if (!q) {
      return [
        {
          name: 'Projects',
          items: projects.slice(0, 6).map((p) => ({
            id: `p-${p.id}`,
            kind: 'project',
            project: p,
            title: p.name,
            run: () => go(`${base}/projects/${p.id}`),
          })),
        },
        { name: 'Actions', items: actions },
      ].filter((g) => g.items.length);
    }

    // Results for an older query stay visible while the new one loads (keepPreviousData).
    const r = results ?? { tasks: [], projects: [], members: [] };
    return [
      {
        name: 'Tasks',
        items: r.tasks.map((t) => ({
          id: `t-${t.id}`,
          kind: 'task',
          task: t,
          title: t.title,
          run: () => go(`${base}/projects/${t.project.id}?task=${t.id}`),
        })),
      },
      {
        name: 'Projects',
        items: r.projects.map((p) => ({
          id: `p-${p.id}`,
          kind: 'project',
          project: p,
          title: p.name,
          run: () => go(`${base}/projects/${p.id}`),
        })),
      },
      {
        name: 'People',
        items: r.members.map((m) => ({
          id: `m-${m.id}`,
          kind: 'member',
          member: m,
          title: m.name,
          run: () => go(`${base}/members`),
        })),
      },
      { name: 'Actions', items: actions },
    ].filter((g) => g.items.length);
  }, [q, query, results, projects, canCreate, base]);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  // Keep the highlight on the first row when results change, and in range.
  useEffect(() => setActive(0), [q]);
  const current = Math.min(active, Math.max(flat.length - 1, 0));

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${current}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [current]);

  if (!open) return null;

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || (e.key === 'n' && e.ctrlKey)) {
      e.preventDefault();
      setActive((current + 1) % Math.max(flat.length, 1));
    } else if (e.key === 'ArrowUp' || (e.key === 'p' && e.ctrlKey)) {
      e.preventDefault();
      setActive((current - 1 + flat.length) % Math.max(flat.length, 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flat[current]?.run();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  const waiting = q && !results;
  const empty = q && results && flat.length === 0;
  let index = -1;

  return createPortal(
    <div className="app-night fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh] text-fg-2">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-[3px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search and commands"
        className="relative flex max-h-[70vh] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl bg-panel shadow-float ring-1 ring-line-strong"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-[18px] w-[18px] shrink-0 text-fg-3" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search tasks, projects and people…"
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-fg placeholder:text-fg-3 focus:outline-none"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flat[current] ? `${listId}-${current}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          {isFetching && q ? (
            <Spinner className="h-4 w-4 text-fg-3" />
          ) : (
            <kbd className="hidden rounded-md bg-white/[.06] px-1.5 py-0.5 font-sans text-[11px] text-fg-3 ring-1 ring-line sm:block">
              esc
            </kbd>
          )}
        </div>

        <div ref={listRef} id={listId} role="listbox" className="scroll-thin overflow-y-auto p-2">
          {waiting && <p className="px-3 py-8 text-center text-sm text-fg-3">Searching…</p>}
          {empty && (
            <p className="px-3 py-10 text-center text-sm text-fg-3">
              Nothing matches <span className="text-fg">“{q}”</span>. Try a task key like WEB-12.
            </p>
          )}
          {!waiting &&
            groups.map((group) => (
              <div key={group.name} role="group" aria-label={group.name} className="mb-1">
                <p className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-fg-3">
                  {group.name}
                </p>
                {group.items.map((item) => {
                  index += 1;
                  const i = index;
                  return (
                    <Row
                      key={item.id}
                      id={`${listId}-${i}`}
                      index={i}
                      item={item}
                      query={q}
                      selected={i === current}
                      onHover={() => setActive(i)}
                    />
                  );
                })}
              </div>
            ))}
        </div>

        <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-fg-3 sm:flex">
          <span className="flex items-center gap-1.5">
            <Key>↑</Key>
            <Key>↓</Key> to move
          </span>
          <span className="flex items-center gap-1.5">
            <Key>
              <CornerDownLeft className="h-3 w-3" />
            </Key>
            to open
          </span>
          <span className="ml-auto">Tip: type a key like WEB-12 to jump to it</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Key({ children }) {
  return (
    <kbd className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded bg-white/[.06] px-1 font-sans ring-1 ring-line">
      {children}
    </kbd>
  );
}

function Row({ id, index, item, query, selected, onHover }) {
  return (
    <div
      id={id}
      data-index={index}
      role="option"
      aria-selected={selected}
      onMouseMove={onHover}
      onClick={item.run}
      className={clsx(
        'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm',
        selected ? 'bg-iris/15 text-fg' : 'text-fg-2',
      )}
    >
      <RowBody item={item} query={query} />
      {selected && <ArrowRight className="h-4 w-4 shrink-0 text-iris-soft" />}
    </div>
  );
}

function RowBody({ item, query }) {
  if (item.kind === 'task') {
    const t = item.task;
    const done = t.status.category === 'done' || t.status.category === 'canceled';
    return (
      <>
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ background: t.status.color }}
          title={t.status.name}
        />
        <span className="w-16 shrink-0 font-mono text-[11px] text-fg-3">
          <Highlight text={t.key} query={query} />
        </span>
        <span className={clsx('min-w-0 flex-1 truncate', done && 'text-fg-3 line-through')}>
          <Highlight text={t.title} query={query} />
        </span>
        <PriorityIcon priority={t.priority} className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden max-w-[9rem] shrink-0 items-center gap-1.5 truncate text-xs text-fg-3 sm:flex">
          <span
            className="h-2 w-2 shrink-0 rounded-[3px]"
            style={{ background: t.project.color }}
          />
          <span className="truncate">{t.project.name}</span>
        </span>
      </>
    );
  }
  if (item.kind === 'project') {
    const p = item.project;
    return (
      <>
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[10px] font-bold text-white"
          style={{ background: p.color }}
        >
          {p.key.slice(0, 2)}
        </span>
        <span className="min-w-0 flex-1 truncate">
          <Highlight text={p.name} query={query} />
        </span>
        {p.archived && <span className="text-xs text-fg-3">Archived</span>}
        <span className="font-mono text-[11px] text-fg-3">{p.key}</span>
      </>
    );
  }
  if (item.kind === 'member') {
    const m = item.member;
    return (
      <>
        <Avatar user={m} size="sm" className="ring-0" />
        <span className="min-w-0 flex-1 truncate">
          <Highlight text={m.name} query={query} />
          <span className="ml-2 text-fg-3">
            <Highlight text={m.email} query={query} />
          </span>
        </span>
        <span className="text-xs capitalize text-fg-3">{m.role}</span>
      </>
    );
  }
  const Icon = item.icon ?? FolderKanban;
  return (
    <>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[.06] text-fg-3">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1 truncate">
        <Highlight text={item.title} query={query} />
      </span>
    </>
  );
}
