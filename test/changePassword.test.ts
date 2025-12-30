import { describe, it, expect } from 'vitest';
import request from 'supertest';
import createApp from '../src/testServer';
import { UsersRepository } from '../src/repository/UsersRepository';

const app = createApp();

describe('Change password', () => {
  it('change password with current password', async () => {
    // ensure user's password is the known sample 'password'
    const ur = new UsersRepository();
    const bcrypt = require('bcryptjs');
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('password', salt);
    ur.updatePassword('u1', hash);

    // login to get token
    const r1 = await request(app).post('/api/login').send({ username: 'alice', password: 'password' });
    expect(r1.status).toBe(200);
    const token = r1.body.token;
    expect(token).toBeDefined();

    const r2 = await request(app).post('/api/change-password').set('Authorization', `Bearer ${token}`).send({ currentPassword: 'password', newPassword: 'pw2' });
    expect(r2.status).toBe(200);

    // confirm new password works
    const r3 = await request(app).post('/api/login').send({ username: 'alice', password: 'pw2' });
    expect(r3.status).toBe(200);
  });
});
