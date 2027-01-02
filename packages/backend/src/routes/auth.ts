// packages/backend/src/routes/auth.ts
import { Router } from 'express';
import { authController } from '../controllers/authController';
import { authenticate } from '../lib/auth';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/logout', authController.logout);
router.post('/refresh', authController.refresh);
router.get('/me', authenticate, authController.me);

export const authRouter = router;
