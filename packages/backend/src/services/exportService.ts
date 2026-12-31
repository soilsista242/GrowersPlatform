// packages/backend/src/services/exportService.ts
import { prisma } from '../lib/prisma';

export const exportService = {
  async exportFarms(params: any, _userId: string) {
    const format = params.format ?? 'json';
    const include_pii = params.include_pii === 'true' || params.include_pii === true;

    const farms = await prisma.farm.findMany({
      include: {
        resources: true,
        challenges: true,
        landUseAreas: true,
        features: true,
        photos: true,
        feedback: true,
        followUps: { orderBy: { updatedAt: 'desc' }, take: 1 },
      },
    });

    const rows = farms.map((f: any) => {
      const base = {
        farm_id: f.id,
        farm_name: f.farmName,
        island: f.island,
        settlement: f.settlement,
        producer_type: f.producerType,
        land_access: f.landAccess,
        total_acres: f.totalAcres,
        total_sq_ft: f.totalSqFt,
        mapped: f.mapped,
        estimated_size: f.estimatedSize,
        created_at: f.createdAt,
      };
      const feedback = f.feedback?.[0];
      const followUp = f.followUps[0];
      return include_pii
        ? {
            ...base,
            farmer_id: f.farmerId,
            water_source: f.resources?.waterSource,
            electricity: f.resources?.electricity,
            urgent_need: f.challenges?.[0]?.urgentNeed,
            barrier: f.challenges?.[0]?.barrier,
            overview_usefulness: feedback?.overviewUsefulness,
            willing_to_pay: feedback?.willingToPay,
            price_range: feedback?.priceRange,
            follow_up_status: followUp?.status,
            next_action: followUp?.nextAction,
          }
        : {
            ...base,
            urgent_need: f.challenges?.[0]?.urgentNeed,
            barrier: f.challenges?.[0]?.barrier,
            overview_usefulness: feedback?.overviewUsefulness,
            willing_to_pay: feedback?.willingToPay,
            price_range: feedback?.priceRange,
            anonymized_reporting_opt_in: feedback?.anonymizedReportingOptIn,
            follow_up_status: followUp?.status,
            next_action: followUp?.nextAction,
          };
    });

    return { format, rows };
  },
};
