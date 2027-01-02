// packages/backend/src/controllers/authController.ts
import { Request, Response } from 'express';
import { z } from 'zod';
import { authService } from '../services/authService';

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional().nullable(),
  whatsapp_pref: z.boolean().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['farmer', 'staff']).default('farmer'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const authController = {
  async register(req: Request, res: Response) {
    const body = registerSchema.parse(req.body);
    const user = await authService.register(body);
    await authService.setAuthCookies(res, user);
    res.status(201).json({ user });
  },

  async login(req: Request, res: Response) {
    const body = loginSchema.parse(req.body);
    const user = await authService.login(body.email, body.password);
    await authService.setAuthCookies(res, user);
    res.json({ user });
  },

  async forgotPassword(req: Request, res: Response) {
    const body = z.object({ email: z.string().email('Invalid email address') }).parse(req.body);
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Password reset requested for ${body.email}`);
    }
    res.json({ ok: true });
  },

  async logout(req: Request, res: Response) {
    await authService.clearAuthCookies(res);
    res.json({ ok: true });
  },

  async refresh(req: Request, res: Response) {
    const result = await authService.refresh(req.cookies?.refresh_token, res);
    res.json(result);
  },

  async me(req: Request, res: Response) {
    const user = await authService.getMe((req as any).user.userId);
    res.json({ user });
  },
};
