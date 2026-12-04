// packages/backend/src/routes/export.ts
import { Router } from 'express';
import { exportController } from '../controllers/exportController';
import { authenticate, requireRole } from '../lib/auth';

const router = Router();

router.use(authenticate, requireRole('staff', 'admin'));

router.get('/farms', exportController.exportFarms);

export const exportRouter = router;
