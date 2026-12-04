// packages/backend/src/routes/ai.ts
import { Router } from 'express';
import { aiController } from '../controllers/aiController';
import { authenticate, requireRole } from '../lib/auth';

const router = Router();

router.use(authenticate);

router.post('/chat', aiController.chat);
router.post('/analyze-photo', aiController.analyzePhoto);
router.post('/summarize-feedback', requireRole('staff', 'admin'), aiController.summarizeFeedback);
router.post('/suggest-next-action', aiController.suggestNextAction);

export const aiRouter = router;
