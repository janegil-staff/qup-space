// apps/web/src/components/board/Mentions.js
'use client';

import { filterMentionable, mentionAtCursor, splitMentions } from '@qup-space/shared';
import clsx from 'clsx';
import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Avatar } from '../ui/Avatar';

/** Comment text with <@id> tokens shown as highlighted @Name. */
export function CommentBody({ body, mentions = [], members = [], meId }) {
  const names = useMemo(() => {
    const map = new Map(members.map((m) => [m.id, m.name]));
    for (const m of mentions) map.set(m.id, m.name);
    return map;
  }, [mentions, members]);
  return (
    <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-fg-2">
      {splitMentions(body).map((part, i) =>
        part.mention ? (
          <span
            key={i}
            className={clsx(
              'rounded px-0.5 font-medium',
              part.mention === meId ? 'bg-iris/25 text-fg' : 'text-iris-soft',
            )}
          >
            @{names.get(part.mention) ?? 'someone'}
          </span>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </p>
  );
}

/**
 * A textarea that suggests people when you type "@". Picking someone inserts "@Name " and calls
 * `onPick(person)`; the parent turns the text into tokens with textToMentions() on send.
 * Arrow keys / Enter / Tab pick from the list while it is open; Escape closes it.
 */
export const MentionTextarea = forwardRef(function MentionTextarea(
  { value, onChange, people, onPick, onKeyDown, className, ...props },
  ref,
) {
  const inner = useRef(null);
  useImperativeHandle(ref, () => inner.current);
  const [cursor, setCursor] = useState(null);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState(null);
  // Where the caret goes after a pick. Applied right after React writes the new text, before
  // the next keystroke, so fast typing continues after the name and not at the end.
  const caretAfterPick = useRef(null);
  useLayoutEffect(() => {
    if (caretAfterPick.current == null || !inner.current) return;
    inner.current.setSelectionRange(caretAfterPick.current, caretAfterPick.current);
    caretAfterPick.current = null;
  }, [value]);

  const at = cursor == null ? null : mentionAtCursor(value, cursor);
  const suggestions = at && dismissed !== at.start ? filterMentionable(people, at.query) : [];
  const open = suggestions.length > 0;
  const current = Math.min(active, suggestions.length - 1);

  const track = (e) => setCursor(e.target.selectionStart);

  const pick = (person) => {
    const before = value.slice(0, at.start);
    const after = value.slice(cursor);
    const insert = `@${person.name} `;
    onChange(before + insert + after);
    onPick(person);
    const next = before.length + insert.length;
    caretAfterPick.current = next;
    setCursor(next);
    setActive(0);
  };

  const handleKeyDown = (e) => {
    if (open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        setActive((current + step + suggestions.length) % suggestions.length);
        return;
      }
      if ((e.key === 'Enter' && !e.metaKey && !e.ctrlKey) || e.key === 'Tab') {
        e.preventDefault();
        pick(suggestions[current]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation(); // close the list, not the drawer
        setDismissed(at.start);
        return;
      }
    }
    onKeyDown?.(e);
  };

  return (
    <div className="relative">
      <textarea
        ref={inner}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          track(e);
          setActive(0);
        }}
        onSelect={track}
        onClick={track}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(() => setCursor(null), 150)}
        className={className}
        aria-autocomplete="list"
        aria-expanded={open}
        {...props}
      />
      {open && (
        <ul
          role="listbox"
          aria-label="Mention someone"
          className="absolute bottom-full left-0 z-20 mb-2 w-64 overflow-hidden rounded-xl bg-raised p-1 shadow-float ring-1 ring-line-strong"
        >
          <li className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-fg-3">
            Mention
          </li>
          {suggestions.map((p, i) => (
            <li
              key={p.id}
              role="option"
              aria-selected={i === current}
              onMouseDown={(e) => {
                e.preventDefault(); // keep focus in the textarea
                pick(p);
              }}
              onMouseMove={() => setActive(i)}
              className={clsx(
                'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm',
                i === current ? 'bg-iris/20 text-fg' : 'text-fg-2',
              )}
            >
              <Avatar user={p} size="sm" className="ring-0" />
              <span className="truncate">{p.name}</span>
              {p.role === 'guest' && <span className="ml-auto text-[11px] text-fg-3">guest</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
