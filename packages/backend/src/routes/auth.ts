// packages/backend/src/routes/auth.ts
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { signAccessToken, signRefreshToken, setAuthCookies, clearAuthCookies, authenticate } from '../lib/auth';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().nullable(),
  whatsapp_pref: z.boolean().optional(),
  password: z.string().min(6),
  role: z.enum(['farmer', 'staff']).default('farmer'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res) => {
  const body = registerSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) {
    res.status(400).json({ error: 'Email already registered', code: 'VALIDATION_ERROR', details: null });
    return;
  }
  const passwordHash = await bcrypt.hash(body.password, 10);
  const user = await prisma.user.create({
    data: {
      email: body.email,
      name: body.name,
      phone: body.phone ?? null,
      whatsappPref: body.whatsapp_pref ?? false,
      role: body.role,
      passwordHash,
    },
    select: { id: true, email: true, name: true, role: true },
  });
  const payload = { userId: user.id, email: user.email, role: user.role };
  setAuthCookies(res, signAccessToken(payload), signRefreshToken(payload));
  res.status(201).json({ user });
});

router.post('/login', async (req, res) => {
  const body = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    res.status(401).json({ error: 'Invalid credentials', code: 'UNAUTHORIZED', details: null });
    return;
  }
  const payload = { userId: user.id, email: user.email, role: user.role };
  setAuthCookies(res, signAccessToken(payload), signRefreshToken(payload));
  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

router.post('/logout', (_req, res) => {
  clearAuthCookies(res);
  res.json({ ok: true });
});

router.post('/refresh', async (req, res) => {
  const token = req.cookies?.refresh_token;
  if (!token) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED', details: null });
    return;
  }
  const payload = require('../lib/auth').verifyRefreshToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Unauthorized', code: 'UNAUTHORIZED', details: null });
    return;
  }
  const fresh = { userId: payload.userId, email: payload.email, role: payload.role };
  setAuthCookies(res, signAccessToken(fresh), signRefreshToken(fresh));
  res.json({ ok: true });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: (req as any).user.userId },
    select: { id: true, email: true, name: true, phone: true, whatsappPref: true, role: true },
  });
  if (!user) {
    res.status(404).json({ error: 'User not found', code: 'NOT_FOUND', details: null });
    return;
  }
  res.json({ user });
});

export const authRouter = router;
