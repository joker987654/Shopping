import { describe, it, expect } from 'vitest';
import request from 'supertest';
import createApp from '../src/testServer';
import { UsersRepository } from '../src/repository/UsersRepository';

const app = createApp();

describe('Password reset flow', () => {
  it('request reset and reset password', async () => {
    const ur = new UsersRepository();
    // ensure user exists
    const u = ur.findByUsername('alice');
    expect(u).toBeDefined();

    // request reset
    const r1 = await request(app).post('/api/request-password-reset').send({ username: 'alice' });
    expect(r1.status).toBe(200);
    const token = r1.body.token;
    expect(token).toBeDefined();

    // reset password
    const r2 = await request(app).post('/api/reset-password').send({ token, newPassword: 'newsecret' });
    expect(r2.status).toBe(200);

    // now we can login with new password via the real server: use /api/login on test app
    const r3 = await request(app).post('/api/login').send({ username: 'alice', password: 'newsecret' });
    expect(r3.status).toBe(200);
  });
});
