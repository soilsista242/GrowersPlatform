// packages/backend/src/routes/staff.ts
import { Router } from 'express';
import { staffController } from '../controllers/staffController';
import { authenticate, requireRole } from '../lib/auth';

const router = Router();

router.use(authenticate, requireRole('staff', 'admin'));

router.get('/farms', staffController.listFarms);
router.get('/farms/:id', staffController.getFarm);
router.put('/farms/:id/follow-up', staffController.updateFollowUp);

export const staffRouter = router;
