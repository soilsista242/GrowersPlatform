// packages/backend/src/routes/feedback.ts
import { Router } from 'express';
import { feedbackController } from '../controllers/feedbackController';
import { authenticate } from '../lib/auth';

const router = Router();

router.use(authenticate);

router.post('/:farmId', feedbackController.create);
router.get('/:farmId', feedbackController.get);

export const feedbackRouter = router;
