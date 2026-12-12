// apps/api/tests/helpers/team.js
// Helpers for integration tests: sign up users and build workspaces with real invites.
import request from 'supertest';
import { expect } from 'vitest';
import { sentEmails } from '../../src/services/emailService.js';

export const WS = '/api/v1/workspaces';

/** Register a user; returns `{ user, token, get, post, patch, put, del }` bound to their access token. */
export async function signUp(app, name) {
  const email = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@example.com`;
  const res = await request(app)
    .post('/api/v1/auth/register')
    .set('X-Client', 'mobile')
    .send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  const auth = (r) => r.set('Authorization', `Bearer ${res.body.accessToken}`);
  return {
    user: res.body.user,
    token: res.body.accessToken,
    get: (url) => auth(request(app).get(url)),
    post: (url, body = {}) => auth(request(app).post(url)).send(body),
    patch: (url, body = {}) => auth(request(app).patch(url)).send(body),
    put: (url, body = {}) => auth(request(app).put(url)).send(body),
    del: (url) => auth(request(app).delete(url)),
  };
}

function lastEmailToken() {
  const text = sentEmails.at(-1).text;
  return new URL(text.match(/https?:\/\/\S+/)[0]).searchParams.get('token');
}

/**
 * Owner creates "Qup DA" and invites one person per entry in `roles`, e.g. { Kari: 'member' }.
 * Returns `{ id, owner, kari, … }` (keys are lowercased names).
 */
export async function team(app, roles = {}) {
  const owner = await signUp(app, 'Owner');
  const created = await owner.post(WS, { name: 'Qup DA' });
  expect(created.status).toBe(201);
  const id = created.body.workspace.id;
  const people = { owner };

  for (const [name, role] of Object.entries(roles)) {
    const person = await signUp(app, name);
    const invite = await owner.post(`${WS}/${id}/invites`, { email: person.user.email, role });
    expect(invite.status).toBe(201);
    const token = lastEmailToken();
    const accepted = await person.post('/api/v1/invites/accept', { token });
    expect(accepted.status).toBe(200);
    people[name.toLowerCase()] = person;
  }
  return { id, ...people };
}
