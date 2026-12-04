// packages/backend/src/services/authService.ts
import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';
import { signAccessToken, signRefreshToken, setAuthCookies, clearAuthCookies } from '../lib/auth';

export const authService = {
  async register(data: {
    name: string;
    email: string;
    phone?: string | null;
    whatsapp_pref?: boolean;
    password: string;
    role?: 'farmer' | 'staff';
  }) {
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      const err: any = new Error('Email already registered');
      err.code = 'VALIDATION_ERROR';
      err.statusCode = 400;
      throw err;
    }
    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        phone: data.phone ?? null,
        whatsappPref: data.whatsapp_pref ?? false,
        role: data.role ?? 'farmer',
        passwordHash,
      },
      select: { id: true, email: true, name: true, role: true },
    });
    return user;
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      const err: any = new Error('Invalid credentials');
      err.code = 'UNAUTHORIZED';
      err.statusCode = 401;
      throw err;
    }
    return { id: user.id, email: user.email, name: user.name, role: user.role };
  },

  async setAuthCookies(res: any, user: { id: string; email: string; role: string }) {
    const payload = { userId: user.id, email: user.email, role: user.role };
    setAuthCookies(res, signAccessToken(payload), signRefreshToken(payload));
  },

  async clearAuthCookies(res: any) {
    clearAuthCookies(res);
  },

  async refresh(refreshToken: string | undefined, res: any) {
    if (!refreshToken) {
      const err: any = new Error('Unauthorized');
      err.code = 'UNAUTHORIZED';
      err.statusCode = 401;
      throw err;
    }
    const { verifyRefreshToken } = require('../lib/auth');
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      const err: any = new Error('Unauthorized');
      err.code = 'UNAUTHORIZED';
      err.statusCode = 401;
      throw err;
    }
    const fresh = { userId: payload.userId, email: payload.email, role: payload.role };
    setAuthCookies(res, signAccessToken(fresh), signRefreshToken(fresh));
    return { ok: true };
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, phone: true, whatsappPref: true, role: true },
    });
    if (!user) {
      const err: any = new Error('User not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    return user;
  },
};
