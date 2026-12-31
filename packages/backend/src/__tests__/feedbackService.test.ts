// packages/backend/src/__tests__/feedbackService.test.ts
import { feedbackService } from '../services/feedbackService';
import { prisma } from '../lib/prisma';

jest.mock('../lib/prisma', () => ({
  prisma: {
    farm: { findUnique: jest.fn() },
    feedback: { create: jest.fn(), findUnique: jest.fn() },
  },
}));

describe('feedbackService.createFeedback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates feedback for the owning farmer', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue({ id: 'farm-1', farmerId: 'user-1' });
    (prisma.feedback.create as jest.Mock).mockResolvedValue({ id: 'fb-1', createdAt: new Date() });

    const data = {
      overview_usefulness: 5,
      most_useful: 'The map',
      top3_features: ['boundary', 'areas'],
      interested_in_trials: true,
      willing_to_pay: false,
      anonymized_reporting_opt_in: true,
    };

    const result = await feedbackService.createFeedback('farm-1', 'user-1', data);

    expect(prisma.feedback.create).toHaveBeenCalledWith({
      data: {
        farmId: 'farm-1',
        overviewUsefulness: 5,
        mostUseful: 'The map',
        unclear: null,
        incorrect: null,
        missing: null,
        top3Features: ['boundary', 'areas'],
        interestedInTrials: true,
        trainingWanted: null,
        trainingFormat: null,
        willingToPay: false,
        priceRange: null,
        paymentValueExplanation: null,
        anonymizedReportingOptIn: true,
      },
    });
    expect(result.id).toBe('fb-1');
  });

  it('throws FORBIDDEN when the user does not own the farm', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue({ id: 'farm-1', farmerId: 'other-user' });

    await expect(
      feedbackService.createFeedback('farm-1', 'user-1', { overview_usefulness: 3, anonymized_reporting_opt_in: false }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
  });
});
