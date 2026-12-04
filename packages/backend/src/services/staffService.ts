// packages/backend/src/services/staffService.ts
import { prisma } from '../lib/prisma';

export const staffService = {
  async listFarms(params: any, userId: string) {
    const page = Math.max(parseInt(String(params.page ?? '1'), 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(String(params.limit ?? '20'), 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params.island) where.island = params.island;
    if (params.producer_type) where.producerType = params.producer_type;
    if (params.follow_up_status) {
      where.followUps = { some: { status: params.follow_up_status } };
    }

    const [farms, total] = await Promise.all([
      prisma.farm.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          farmer: { select: { name: true, phone: true, email: true } },
          followUps: { orderBy: { updatedAt: 'desc' }, take: 1 },
          _count: { select: { feedback: true } },
        },
      }),
      prisma.farm.count({ where }),
    ]);

    return {
      farms: farms.map((f: any) => ({
        id: f.id,
        farm_name: f.farmName,
        farmer_name: f.farmer?.name ?? null,
        farmer_phone: f.farmer?.phone ?? null,
        farmer_email: f.farmer?.email ?? null,
        island: f.island,
        producer_type: f.producerType,
        land_access: f.landAccess,
        mapped: f.mapped,
        total_acres: f.totalAcres,
        urgent_need: f.challenges?.[0]?.urgentNeed,
        follow_up_status: f.followUps[0]?.status ?? null,
        created_at: f.createdAt,
      })),
      meta: { page, limit, total, total_pages: Math.ceil(total / limit) },
    };
  },

  async getFarmById(id: string, userId: string) {
    const farm = await prisma.farm.findUnique({
      where: { id },
      include: {
        goals: true,
        resources: true,
        challenges: true,
        productionStatus: true,
        landUseAreas: true,
        features: true,
        photos: true,
        feedback: true,
        followUps: { orderBy: { updatedAt: 'desc' } },
      },
    });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }
    return farm;
  },

  async updateFollowUp(farmId: string, staffId: string, data: any) {
    const farm = await prisma.farm.findUnique({ where: { id: farmId } });
    if (!farm) {
      const err: any = new Error('Farm not found');
      err.code = 'NOT_FOUND';
      err.statusCode = 404;
      throw err;
    }

    const followUp = await prisma.followUp.upsert({
      where: { farmId_staffId: { farmId, staffId } },
      create: {
        farmId,
        staffId,
        nextAction: data.next_action ?? null,
        status: data.status,
        notes: data.notes ?? null,
      },
      update: {
        nextAction: data.next_action ?? null,
        status: data.status,
        notes: data.notes ?? null,
        updatedAt: new Date(),
      },
    });
    return { follow_up: followUp };
  },
};
