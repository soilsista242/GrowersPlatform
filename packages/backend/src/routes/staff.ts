// packages/backend/src/routes/staff.ts
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole } from '../lib/auth';
import { FollowUpSchema } from '@soilsista/shared';
import { buildOverview } from './farms';

const router = Router();

router.use(authenticate, requireRole('staff', 'admin'));

router.get('/farms', async (req, res) => {
  const page = Math.max(parseInt(req.query.page as string, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit as string, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (req.query.island) where.island = req.query.island;
  if (req.query.producer_type) where.producerType = req.query.producer_type;
  if (req.query.follow_up_status) {
    where.followUps = { some: { status: req.query.follow_up_status } };
  }

  const [farms, total] = await Promise.all([
    prisma.farm.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        followUps: { orderBy: { updatedAt: 'desc' }, take: 1 },
        _count: { select: { feedback: true } },
      },
    }),
    prisma.farm.count({ where }),
  ]);

  res.json({
    farms: farms.map((f: any) => ({
      id: f.id,
      farm_name: f.farmName,
      farmer_name: f.farmerId,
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
  });
});

router.get('/farms/:id', async (req, res) => {
  const { id } = req.params;
  const farm = await prisma.farm.findUnique({
    where: { id },
    include: { goals: true, resources: true, challenges: true, productionStatus: true, landUseAreas: true, features: true, photos: true, feedback: true, followUps: { orderBy: { updatedAt: 'desc' } } },
  });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }
  res.json({ farm: { ...farm, overview: require('./farms').buildOverview(farm) } });
});

router.put('/farms/:id/follow-up', async (req, res) => {
  const { id } = req.params;
  const body = FollowUpSchema.parse(req.body);
  const staffId = (req as any).user.userId;

  const farm = await prisma.farm.findUnique({ where: { id } });
  if (!farm) {
    res.status(404).json({ error: 'Farm not found', code: 'NOT_FOUND', details: null });
    return;
  }

  const followUp = await prisma.followUp.upsert({
    where: { farmId_staffId: { farmId: id, staffId } },
    create: { farmId: id, staffId, nextAction: body.next_action ?? null, status: body.status, notes: body.notes ?? null },
    update: { nextAction: body.next_action ?? null, status: body.status, notes: body.notes ?? null, updatedAt: new Date() },
  });
  res.json({ follow_up: followUp });
});

export const staffRouter = router;
