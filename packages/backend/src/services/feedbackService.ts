// packages/backend/src/services/feedbackService.ts
import { prisma } from '../lib/prisma';

export const feedbackService = {
  async createFeedback(farmId: string, userId: string, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }

    const feedback = await prisma.feedback.create({
      data: {
        farmId,
        overviewUsefulness: bodyNumber(data.overview_usefulness),
        mostUseful: data.most_useful ?? null,
        unclear: data.unclear ?? null,
        incorrect: data.incorrect ?? null,
        missing: data.missing ?? null,
        top3Features: data.top3_features,
        interestedInTrials: data.interested_in_trials ?? null,
        trainingWanted: data.training_wanted ?? null,
        trainingFormat: data.training_format ?? null,
        willingToPay: data.willing_to_pay ?? null,
        priceRange: data.price_range ?? null,
        paymentValueExplanation: data.payment_value_explanation ?? null,
        anonymizedReportingOptIn: data.anonymized_reporting_opt_in ?? false,
      },
    });
    return { id: feedback.id, createdAt: feedback.createdAt };
  },

  async getFeedback(farmId: string, userId: string, isStaff: boolean) {
    const farm = await prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    if (!isStaff && farm.farmerId !== userId) {
      const err: any = new Error('Forbidden');
      err.code = 'FORBIDDEN';
      err.statusCode = 403;
      throw err;
    }
    const feedback = await prisma.feedback.findUnique({ where: { farmId } });
    return { feedback };
  },
};

function bodyNumber(value: any): number | null {
  if (value === undefined || value === null) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}
