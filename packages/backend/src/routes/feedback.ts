// packages/backend/src/routes/feedback.ts
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate } from '../lib/auth';
import { FeedbackSchema } from '@soilsista/shared';

const router = Router();

router.use(authenticate);

router.post('/:farmId', async (req, res) => {
  const { farmId } = req.params;
  const body = FeedbackSchema.parse(req.body);
  const userId = (req as any).user.userId;

  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  if (farm.farmerId !== userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }

  const feedback = await prisma.feedback.create({
    data: {
      farmId,
      overviewUsefulness: body.overview_usefulness ?? null,
      mostUseful: body.most_useful ?? null,
      unclear: body.unclear ?? null,
      incorrect: body.incorrect ?? null,
      missing: body.missing ?? null,
      top3Features: body.top3_features,
      interestedInTrials: body.interested_in_trials ?? null,
      trainingWanted: body.training_wanted ?? null,
      trainingFormat: body.training_format ?? null,
      willingToPay: body.willing_to_pay ?? null,
      priceRange: body.price_range ?? null,
      paymentValueExplanation: body.payment_value_explanation ?? null,
      anonymizedReportingOptIn: body.anonymized_reporting_opt_in ?? false,
    },
  });
  res.status(201).json({ feedback: { id: feedback.id, createdAt: feedback.createdAt } });
});

router.get('/:farmId', authenticate, async (req, res) => {
  const { farmId } = req.params;
  const user = (req as any).user as { userId: string; role: string };
  const farm = await prisma.farm.findUnique({ where: { id: farmId } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  if (user.role !== 'staff' && user.role !== 'admin' && farm.farmerId !== user.userId) {
    res.status(403).json({ error: 'Forbidden', code: 'FORBIDDEN', details: null });
    return;
  }
  const feedback = await prisma.feedback.findUnique({ where: { farmId } });
  res.json({ feedback });
});

export const feedbackRouter = router;
