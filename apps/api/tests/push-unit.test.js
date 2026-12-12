// apps/api/tests/push-unit.test.js
// Push logic that needs no database: Expo client, reminder grouping, assignee diff.
import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { groupReminders } from '../src/jobs/dueReminders.js';
import { EXPO_PUSH_URL, sendExpoPush } from '../src/services/push/expoClient.js';
import { addedIds } from '../src/services/push/taskNotifications.js';

function fakeFetch(respond) {
  const calls = [];
  const impl = async (url, init) => {
    const batch = JSON.parse(init.body);
    calls.push({ url, headers: init.headers, batch });
    return { ok: true, json: async () => ({ data: batch.map(respond) }) };
  };
  return { impl, calls };
}

const msg = (n) => ({ to: `ExponentPushToken[${n}]`, title: 't', body: 'b' });

describe('sendExpoPush', () => {
  it('sends in batches of 100 and counts ok tickets', async () => {
    const { impl, calls } = fakeFetch(() => ({ status: 'ok', id: 'x' }));
    const messages = Array.from({ length: 250 }, (_, i) => msg(i));
    const result = await sendExpoPush(messages, { fetchImpl: impl });
    expect(calls.map((c) => c.batch.length)).toEqual([100, 100, 50]);
    expect(calls[0].url).toBe(EXPO_PUSH_URL);
    expect(result).toEqual({ sent: 250, invalidTokens: [] });
  });

  it('reports tokens that are no longer registered', async () => {
    const { impl } = fakeFetch((m) =>
      m.to.includes('[dead]')
        ? { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } }
        : { status: 'ok' },
    );
    const result = await sendExpoPush([msg('a'), msg('dead'), msg('b')], { fetchImpl: impl });
    expect(result).toEqual({ sent: 2, invalidTokens: ['ExponentPushToken[dead]'] });
  });

  it('sends the access token when given', async () => {
    const { impl, calls } = fakeFetch(() => ({ status: 'ok' }));
    await sendExpoPush([msg(1)], { fetchImpl: impl, accessToken: 'secret' });
    expect(calls[0].headers.Authorization).toBe('Bearer secret');
  });

  it('throws on HTTP errors', async () => {
    const impl = async () => ({ ok: false, status: 503 });
    await expect(sendExpoPush([msg(1)], { fetchImpl: impl })).rejects.toThrow('HTTP 503');
  });
});

describe('groupReminders', () => {
  const ws = new mongoose.Types.ObjectId();
  const task = (title, assignees) => ({
    _id: new mongoose.Types.ObjectId(),
    key: `QW-${title.length}`,
    title,
    workspace: ws,
    assignees,
  });

  it('sends one task directly and summarises several', () => {
    const [a, b] = ['u-a', 'u-b'];
    const reminders = groupReminders([
      task('Ship', [a, b]),
      task('Docs', [b]),
      task('Test', [b]),
      task('Deploy', [b]),
    ]);
    const forA = reminders.find((r) => r.userId === a);
    const forB = reminders.find((r) => r.userId === b);
    expect(forA).toMatchObject({
      title: 'Due today',
      body: 'QW-4: Ship',
      data: { type: 'task', workspaceId: String(ws) },
    });
    expect(forB).toMatchObject({
      title: '4 tasks due today',
      body: 'Ship · Docs · Test …',
      data: { type: 'today', workspaceId: String(ws) },
    });
  });
});

describe('addedIds', () => {
  it('returns only newly added assignees', () => {
    const x = new mongoose.Types.ObjectId();
    const y = new mongoose.Types.ObjectId();
    expect(addedIds([x], [String(x), String(y)])).toEqual([String(y)]);
    expect(addedIds([], [String(x)])).toEqual([String(x)]);
    expect(addedIds([x, y], [String(x)])).toEqual([]);
  });
});
