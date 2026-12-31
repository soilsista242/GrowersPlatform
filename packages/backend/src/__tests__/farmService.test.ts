// packages/backend/src/__tests__/farmService.test.ts
import { farmService } from '../services/farmService';
import { prisma } from '../lib/prisma';

jest.mock('../lib/prisma', () => ({
  prisma: {
    farm: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    user: { findUnique: jest.fn() },
    resource: { create: jest.fn(), upsert: jest.fn() },
    productionStatus: { create: jest.fn() },
    goal: { create: jest.fn() },
    challenge: { create: jest.fn() },
    landUseArea: { deleteMany: jest.fn(), createMany: jest.fn() },
    farmFeature: { createMany: jest.fn() },
    followUp: { upsert: jest.fn() },
  },
}));

const baseFarm: any = {
  id: 'farm-1',
  farmerId: 'user-1',
  farmName: 'Green Acres',
  island: 'Grand Bahama',
  settlement: 'Freeport',
  boundaryGeojson: null,
  totalAcres: null,
  totalSqFt: null,
  estimatedSize: false,
  centerLat: null,
  centerLng: null,
  mapped: false,
  landUseAreas: [],
  features: [],
  photos: [],
  feedback: [],
  followUps: [],
  goals: [],
  challenges: [],
  resources: null,
  productionStatus: null,
};

describe('farmService.buildNeeds', () => {
  it('derives needs summary from challenges and follow-up', () => {
    const farm = {
      ...baseFarm,
      id: 'farm-2',
      challenges: [
        { constraint: 'pests', urgentNeed: 'organic_pesticide', barrier: 'cost' },
        { constraint: 'drought', urgentNeed: 'water_tank', barrier: 'access' },
      ],
      followUps: [
        { nextAction: 'Contact agronomist', status: 'in_progress', notes: 'Pending visit' },
      ],
    };
    const needs = farmService.buildNeeds(farm);

    expect(needs.farm_id).toBe('farm-2');
    expect(needs.immediate_need).toBe('organic_pesticide');
    expect(needs.underlying_barrier).toBe('cost');
    expect(needs.next_action).toBe('Contact agronomist');
    expect(needs.next_action_editable).toBe(true);
    expect(needs.follow_up_status).toBe('in_progress');
    expect(needs.staff_notes).toBe('Pending visit');
    expect(needs.main_limitations).toContain('pests — urgent: organic_pesticide — barrier: cost');
    expect(needs.main_limitations).toContain('drought — urgent: water_tank — barrier: access');
  });

  it('handles missing challenges, resources, and follow-up', () => {
    const needs = farmService.buildNeeds(baseFarm);
    expect(needs.immediate_need).toBeNull();
    expect(needs.underlying_barrier).toBeNull();
    expect(needs.next_action).toBeNull();
    expect(needs.follow_up_status).toBeNull();
    expect(needs.staff_notes).toBeNull();
    expect(Array.isArray(needs.main_limitations)).toBe(true);
    expect(needs.main_limitations.length).toBeGreaterThan(0);
  });
});

describe('farmService.createFarm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates farm with resource, production status, goal and challenge', async () => {
    (prisma.farm.create as jest.Mock).mockResolvedValue({ ...baseFarm, id: 'farm-new' });
    (prisma.resource.create as jest.Mock).mockResolvedValue({});
    (prisma.productionStatus.create as jest.Mock).mockResolvedValue({});
    (prisma.goal.create as jest.Mock).mockResolvedValue({});
    (prisma.challenge.create as jest.Mock).mockResolvedValue({});
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue(baseFarm);

    const data = {
      farm_name: 'Green Acres',
      island: 'Grand Bahama',
      water_source: 'rain',
      water_reliability: 'seasonal',
      electricity: true,
      production_status: 'active',
      goal: 'expand',
      goal_description: 'Grow more',
      constraint: 'pests',
      urgent_need: 'pesticide',
      barrier: 'cost',
    };

    await farmService.createFarm('user-1', data);

    expect(prisma.farm.create).toHaveBeenCalledWith({
      data: {
        farmerId: 'user-1',
        farmName: 'Green Acres',
        island: 'Grand Bahama',
        settlement: null,
        producerType: null,
        landAccess: null,
        estimatedSize: false,
        mapped: false,
      },
    });
    expect(prisma.resource.create).toHaveBeenCalledWith({
      data: {
        farmId: 'farm-new',
        waterSource: 'rain',
        waterReliability: 'seasonal',
        waterStorage: null,
        electricity: true,
        soilConditions: null,
        landPrepMethod: null,
        equipmentAccess: null,
      },
    });
    expect(prisma.productionStatus.create).toHaveBeenCalledWith({
      data: { farmId: 'farm-new', status: 'active' },
    });
    expect(prisma.goal.create).toHaveBeenCalledWith({
      data: { farmId: 'farm-new', type: 'expand', description: 'Grow more' },
    });
    expect(prisma.challenge.create).toHaveBeenCalledWith({
      data: { farmId: 'farm-new', constraint: 'pests', urgentNeed: 'pesticide', barrier: 'cost' },
    });
  });

  it('saves boundary and marks farm mapped', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue(baseFarm);
    (prisma.farm.update as jest.Mock).mockResolvedValue({ ...baseFarm, mapped: true });

    const data = {
      geojson: { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] },
      total_acres: 2.5,
      total_sq_ft: 108900,
      estimated_size: true,
      center_lat: 26.5,
      center_lng: -78.6,
    };

    const result = await farmService.saveBoundary('farm-1', 'user-1', false, data);

    expect(prisma.farm.update).toHaveBeenCalledWith({
      where: { id: 'farm-1' },
      data: {
        boundaryGeojson: data.geojson,
        totalAcres: 2.5,
        totalSqFt: 108900,
        estimatedSize: true,
        centerLat: 26.5,
        centerLng: -78.6,
        mapped: true,
      },
    });
    expect(result.mapped).toBe(true);
  });

  it('saves land-use areas replacing existing ones', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue(baseFarm);
    (prisma.landUseArea.deleteMany as jest.Mock).mockResolvedValue({ count: 2 });
    (prisma.landUseArea.createMany as jest.Mock).mockResolvedValue({ count: 3 });

    const data = {
      areas: [
        { type: 'cultivated', area_sq_ft: 50000, geojson: { type: 'Polygon', coordinates: [] } },
        { type: 'infrastructure', area_sq_ft: 10000, geojson: { type: 'Polygon', coordinates: [] } },
      ],
    };

    const result = await farmService.saveAreas('farm-1', 'user-1', false, data);

    expect(prisma.landUseArea.deleteMany).toHaveBeenCalledWith({ where: { farmId: 'farm-1' } });
    expect(prisma.landUseArea.createMany).toHaveBeenCalledWith({
      data: [
        { farmId: 'farm-1', type: 'cultivated', areaSqFt: 50000, geojson: data.areas[0].geojson },
        { farmId: 'farm-1', type: 'infrastructure', areaSqFt: 10000, geojson: data.areas[1].geojson },
      ],
    });
    expect(result.total_mapped_sq_ft).toBe(60000);
  });

  it('saves features with defaults', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue(baseFarm);
    (prisma.farmFeature.createMany as jest.Mock).mockResolvedValue({ count: 1 });

    const data = {
      features: [
        {
          type: 'problem',
          sub_type: 'flooding',
          location: { type: 'Point', coordinates: [-78.6, 26.5] },
          description: 'Standing water',
        },
      ],
    };

    const result = await farmService.saveFeatures('farm-1', 'user-1', false, data);

    expect(prisma.farmFeature.createMany).toHaveBeenCalledWith({
      data: [
        {
          farmId: 'farm-1',
          type: 'problem',
          subType: 'flooding',
          location: { type: 'Point', coordinates: [-78.6, 26.5] },
          description: 'Standing water',
          status: 'farmer_reported',
          photoUrl: null,
        },
      ],
    });
    expect(result.features).toHaveLength(1);
  });
});
