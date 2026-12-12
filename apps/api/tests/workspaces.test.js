// apps/api/tests/workspaces.test.js
// Workspaces, members, roles and invites against an in-memory MongoDB.
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { Invite } from '../src/models/Invite.js';
import { Membership } from '../src/models/Membership.js';
import { Workspace } from '../src/models/Workspace.js';
import { sentEmails } from '../src/services/emailService.js';
import { clearDb, startDb, stopDb } from './helpers/db.js';

const app = createApp();
const WS = '/api/v1/workspaces';

beforeAll(startDb);
afterAll(stopDb);
beforeEach(async () => {
  await clearDb();
  sentEmails.length = 0;
});

/** Register a user and return a small client bound to their access token. */
async function signUp(
  name,
  email = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@example.com`,
) {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .set('X-Client', 'mobile')
    .send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  const auth = (r) => r.set('Authorization', `Bearer ${res.body.accessToken}`);
  return {
    user: res.body.user,
    get: (url) => auth(request(app).get(url)),
    post: (url, body = {}) => auth(request(app).post(url)).send(body),
    patch: (url, body = {}) => auth(request(app).patch(url)).send(body),
    del: (url) => auth(request(app).delete(url)),
  };
}

function lastInviteToken() {
  const text = sentEmails.at(-1).text;
  return new URL(text.match(/https?:\/\/\S+/)[0]).searchParams.get('token');
}

/** Owner creates a workspace and adds `others` with the given roles via real invites. */
async function team(roles = {}) {
  const owner = await signUp('Owner');
  const created = await owner.post(WS, { name: 'Qup DA' });
  const id = created.body.workspace.id;
  const people = { owner };

  for (const [name, role] of Object.entries(roles)) {
    const person = await signUp(name);
    const inv = await owner.post(`${WS}/${id}/invites`, { email: person.user.email, role });
    expect(inv.status).toBe(201);
    const acc = await person.post('/api/v1/invites/accept', { token: lastInviteToken() });
    expect(acc.status).toBe(200);
    people[name.toLowerCase()] = person;
  }
  return { id, ...people };
}

describe('personal workspace', () => {
  it('is created on sign up with the user as owner', async () => {
    const jan = await signUp('Jan Egil');
    const res = await jan.get(WS);
    expect(res.status).toBe(200);
    expect(res.body.workspaces).toHaveLength(1);
    expect(res.body.workspaces[0]).toMatchObject({ name: "Jan's workspace", role: 'owner' });
    expect(res.body.workspaces[0].slug).toMatch(/^jan-s-workspace-[a-z0-9]+$/);
  });
});

describe('workspaces', () => {
  it('creates, reads, renames and deletes', async () => {
    const jan = await signUp('Jan');
    const created = await jan.post(WS, { name: '  Qup DA  ' });
    expect(created.status).toBe(201);
    expect(created.body.workspace).toMatchObject({ name: 'Qup DA', role: 'owner', plan: 'free' });
    const id = created.body.workspace.id;

    const got = await jan.get(`${WS}/${id}`);
    expect(got.body.workspace).toMatchObject({ id, role: 'owner', memberCount: 1 });

    const renamed = await jan.patch(`${WS}/${id}`, { name: 'Qup Studio' });
    expect(renamed.body.workspace.name).toBe('Qup Studio');

    expect((await jan.get(WS)).body.workspaces).toHaveLength(2);

    expect((await jan.del(`${WS}/${id}`)).status).toBe(204);
    expect(await Workspace.findById(id)).toBeNull();
    expect(await Membership.countDocuments({ workspace: id })).toBe(0);
  });

  it('hides workspaces from non-members with 404', async () => {
    const { id } = await team();
    const stranger = await signUp('Stranger');
    const res = await stranger.get(`${WS}/${id}`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('WORKSPACE_NOT_FOUND');
    expect((await stranger.get(`${WS}/not-an-id`)).status).toBe(404);
  });

  it('validates names', async () => {
    const jan = await signUp('Jan');
    const res = await jan.post(WS, { name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.name).toBe('Name is required');
  });
});

describe('roles', () => {
  it('lets admins rename but not delete', async () => {
    const { id, admin } = await team({ Admin: 'admin' });
    expect((await admin.patch(`${WS}/${id}`, { name: 'New' })).status).toBe(200);
    const del = await admin.del(`${WS}/${id}`);
    expect(del.status).toBe(403);
    expect(del.body.error.code).toBe('INSUFFICIENT_ROLE');
  });

  it('lets members and guests read but not manage', async () => {
    const { id, member, guest } = await team({ Member: 'member', Guest: 'guest' });
    expect((await member.get(`${WS}/${id}`)).status).toBe(200);
    expect((await guest.get(`${WS}/${id}/members`)).status).toBe(200);
    expect((await member.patch(`${WS}/${id}`, { name: 'X' })).status).toBe(403);
    expect((await member.get(`${WS}/${id}/invites`)).status).toBe(403);
    expect((await guest.post(`${WS}/${id}/invites`, { email: 'x@example.com' })).status).toBe(403);
  });
});

describe('members', () => {
  it('lists members by role, then name', async () => {
    const { id, owner } = await team({
      Zed: 'member',
      Amy: 'member',
      Admin: 'admin',
      Guest: 'guest',
    });
    const res = await owner.get(`${WS}/${id}/members`);
    expect(res.body.members.map((m) => `${m.role}:${m.name}`)).toEqual([
      'owner:Owner',
      'admin:Admin',
      'member:Amy',
      'member:Zed',
      'guest:Guest',
    ]);
    expect(res.body.members[0]).toHaveProperty('email', 'owner@example.com');
  });

  it('admins manage members and guests, but only the owner manages admins', async () => {
    const { id, owner, admin, member, guest } = await team({
      Admin: 'admin',
      Member: 'member',
      Guest: 'guest',
    });

    const promote = await admin.patch(`${WS}/${id}/members/${guest.user.id}`, { role: 'member' });
    expect(promote.status).toBe(200);
    expect(promote.body.member.role).toBe('member');

    const toAdmin = await admin.patch(`${WS}/${id}/members/${member.user.id}`, { role: 'admin' });
    expect(toAdmin.status).toBe(403);
    expect(toAdmin.body.error.code).toBe('OWNER_ONLY');

    const byOwner = await owner.patch(`${WS}/${id}/members/${member.user.id}`, { role: 'admin' });
    expect(byOwner.body.member.role).toBe('admin');
  });

  it('protects the owner and your own role', async () => {
    const { id, owner, admin } = await team({ Admin: 'admin' });
    const changeOwner = await admin.patch(`${WS}/${id}/members/${owner.user.id}`, {
      role: 'member',
    });
    expect(changeOwner.status).toBe(403);
    expect(changeOwner.body.error.code).toBe('CANNOT_CHANGE_OWNER');

    const self = await owner.patch(`${WS}/${id}/members/${owner.user.id}`, { role: 'admin' });
    expect(self.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');

    const ownerRole = await owner.patch(`${WS}/${id}/members/${admin.user.id}`, { role: 'owner' });
    expect(ownerRole.status).toBe(400);
  });

  it('removes members with the right permissions', async () => {
    const { id, owner, admin, member, guest } = await team({
      Admin: 'admin',
      Member: 'member',
      Guest: 'guest',
    });

    expect((await member.del(`${WS}/${id}/members/${guest.user.id}`)).status).toBe(403);
    expect((await admin.del(`${WS}/${id}/members/${owner.user.id}`)).status).toBe(403);
    expect((await admin.del(`${WS}/${id}/members/${guest.user.id}`)).status).toBe(204);
    expect((await owner.del(`${WS}/${id}/members/${admin.user.id}`)).status).toBe(204);

    expect((await guest.get(`${WS}/${id}`)).status).toBe(404);
  });

  it('lets anyone but the owner leave', async () => {
    const { id, owner, guest } = await team({ Guest: 'guest' });
    expect((await guest.del(`${WS}/${id}/members/${guest.user.id}`)).status).toBe(204);

    const ownerLeaves = await owner.del(`${WS}/${id}/members/${owner.user.id}`);
    expect(ownerLeaves.status).toBe(400);
    expect(ownerLeaves.body.error.code).toBe('OWNER_CANNOT_LEAVE');
  });

  it('transfers ownership', async () => {
    const { id, owner, member } = await team({ Member: 'member' });
    const res = await owner.post(`${WS}/${id}/transfer-ownership`, { userId: member.user.id });
    expect(res.status).toBe(200);
    expect(res.body.workspace.role).toBe('admin');

    const members = (await member.get(`${WS}/${id}/members`)).body.members;
    expect(members.find((m) => m.id === member.user.id).role).toBe('owner');
    expect(members.find((m) => m.id === owner.user.id).role).toBe('admin');
    expect((await Workspace.findById(id)).owner.toString()).toBe(member.user.id);

    expect((await owner.del(`${WS}/${id}`)).status).toBe(403);
    expect((await member.del(`${WS}/${id}`)).status).toBe(204);
  });
});

describe('invites', () => {
  it('emails an invite and shows a public preview', async () => {
    const { id, owner } = await team();
    const res = await owner.post(`${WS}/${id}/invites`, {
      email: 'New@Example.com',
      role: 'member',
    });
    expect(res.status).toBe(201);
    expect(res.body.invite).toMatchObject({ email: 'new@example.com', role: 'member' });
    expect(res.body.invite.tokenHash).toBeUndefined();

    const email = sentEmails.at(-1);
    expect(email.to).toBe('new@example.com');
    expect(email.subject).toBe('Owner invited you to Qup DA on Qup Space');

    const preview = await request(app).get(`/api/v1/invites/${lastInviteToken()}`);
    expect(preview.status).toBe(200);
    expect(preview.body.invite).toMatchObject({
      email: 'new@example.com',
      role: 'member',
      status: 'pending',
      workspace: { name: 'Qup DA' },
      invitedBy: { name: 'Owner' },
    });
  });

  it('lets a new user sign up and accept', async () => {
    const { id, owner } = await team();
    await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com', role: 'guest' });
    const token = lastInviteToken();

    const kari = await signUp('Kari');
    const res = await kari.post('/api/v1/invites/accept', { token });
    expect(res.status).toBe(200);
    expect(res.body.workspace).toMatchObject({ id, name: 'Qup DA', role: 'guest' });

    const again = await kari.post('/api/v1/invites/accept', { token });
    expect(again.status).toBe(410);
    expect(again.body.error.code).toBe('INVITE_USED');

    const me = await kari.get('/api/v1/auth/me');
    expect(me.body.user.emailVerified).toBe(true);
  });

  it('only the invited email can accept', async () => {
    const { id, owner } = await team();
    await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com' });
    const token = lastInviteToken(); // read it before sign-up sends a verification email
    const other = await signUp('Other');
    const res = await other.post('/api/v1/invites/accept', { token });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('INVITE_EMAIL_MISMATCH');
    expect(res.body.error.message).toContain('kari@example.com');
  });

  it('a new invite replaces the old one for the same email', async () => {
    const { id, owner } = await team();
    await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com' });
    const first = lastInviteToken();
    await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com', role: 'guest' });

    const list = await owner.get(`${WS}/${id}/invites`);
    expect(list.body.invites).toHaveLength(1);
    expect(list.body.invites[0].role).toBe('guest');

    const kari = await signUp('Kari');
    const res = await kari.post('/api/v1/invites/accept', { token: first });
    expect(res.status).toBe(410);
    expect(res.body.error.code).toBe('INVITE_EXPIRED');
  });

  it('can be revoked', async () => {
    const { id, owner } = await team();
    const created = await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com' });
    const token = lastInviteToken();
    expect((await owner.del(`${WS}/${id}/invites/${created.body.invite.id}`)).status).toBe(204);
    expect((await owner.get(`${WS}/${id}/invites`)).body.invites).toHaveLength(0);

    const preview = await request(app).get(`/api/v1/invites/${token}`);
    expect(preview.body.invite.status).toBe('revoked');
  });

  it('expires', async () => {
    const { id, owner } = await team();
    await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com' });
    const token = lastInviteToken();
    await Invite.updateMany({}, { expiresAt: new Date(Date.now() - 1000) });

    const kari = await signUp('Kari');
    expect((await kari.post('/api/v1/invites/accept', { token })).status).toBe(410);
  });

  it('rejects inviting existing members, and admins unless you are the owner', async () => {
    const { id, owner, admin, member } = await team({ Admin: 'admin', Member: 'member' });
    const dup = await owner.post(`${WS}/${id}/invites`, { email: member.user.email });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('ALREADY_MEMBER');

    const adminInvite = await admin.post(`${WS}/${id}/invites`, {
      email: 'x@example.com',
      role: 'admin',
    });
    expect(adminInvite.status).toBe(403);
    expect(adminInvite.body.error.code).toBe('OWNER_ONLY');

    expect((await admin.post(`${WS}/${id}/invites`, { email: 'x@example.com' })).status).toBe(201);
  });

  it('returns 404 for unknown tokens', async () => {
    const res = await request(app).get('/api/v1/invites/nope');
    expect(res.status).toBe(404);
  });

  it('deleting a workspace removes its invites', async () => {
    const { id, owner } = await team();
    await owner.post(`${WS}/${id}/invites`, { email: 'kari@example.com' });
    await owner.del(`${WS}/${id}`);
    expect(await Invite.countDocuments({ workspace: id })).toBe(0);
  });
});
