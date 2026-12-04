// packages/backend/src/__tests__/farmServiceOverview.test.ts
import { farmService, farmOverviewMethods } from '../services/farmService';
import { prisma } from '../lib/prisma';

jest.mock('../lib/prisma', () => ({
  prisma: {
    user: { findUnique: jest.fn(), update: jest.fn() },
    farm: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    resource: { create: jest.fn(), upsert: jest.fn() },
    productionStatus: { create: jest.fn() },
    goal: { create: jest.fn() },
    challenge: { create: jest.fn() },
    landUseArea: { deleteMany: jest.fn(), createMany: jest.fn() },
    farmFeature: { createMany: jest.fn() },
    farmPhoto: { create: jest.fn() },
  },
}));

describe('farmOverviewMethods.buildOverview', () => {
  const baseFarm: any = {
    id: 'farm-1',
    farmName: 'Green Acres',
    island: 'Grand Bahama',
    settlement: 'Freeport',
    boundaryGeojson: { type: 'Polygon', coordinates: [] },
    centerLat: 26.5,
    centerLng: -78.6,
    totalAcres: 5.0,
    totalSqFt: 217800,
    landUseAreas: [
      { type: 'cultivated', areaSqFt: 100000 },
      { type: 'unused_potential', areaSqFt: 50000 },
      { type: 'infrastructure', areaSqFt: 30000 },
    ],
    productionStatus: { status: 'planted' },
    goals: [{ type: 'commercial', description: 'Sell produce at market' }],
    resources: {
      waterSource: 'rainwater',
      waterReliability: 'seasonal',
      waterStorage: 'tank',
      electricity: 'solar',
      soilConditions: 'sandy',
      landPrepMethod: 'manual',
      equipmentAccess: 'tractor_rental',
    },
    challenges: [{ constraint: 'pests', urgentNeed: 'organic_pesticide', barrier: 'cost' }],
    features: [
      { type: 'irrigation', subType: 'drip', status: 'installed', description: 'Drip lines' },
    ],
    feedback: [],
    followUps: [],
  };

  it('calculates area percentages correctly', () => {
    const overview = farmOverviewMethods.buildOverview(baseFarm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(180000);
    expect(overview.land_use.areas).toHaveLength(3);

    const cultivated = overview.land_use.areas.find((a: any) => a.type === 'cultivated')!;
    expect(cultivated.area_sq_ft).toBe(100000);
    expect(cultivated.percent_of_mapped).toBe(55.6);

    const unused = overview.land_use.areas.find((a: any) => a.type === 'unused_potential')!;
    expect(unused.area_sq_ft).toBe(50000);
    expect(unused.percent_of_mapped).toBe(27.8);
  });

  it('includes production status and goal', () => {
    const overview = farmOverviewMethods.buildOverview(baseFarm);

    expect(overview.production.status).toBe('planted');
    expect(overview.production.goal).toBe('commercial');
    expect(overview.production.goal_description).toBe('Sell produce at market');
  });

  it('includes resource details', () => {
    const overview = farmOverviewMethods.buildOverview(baseFarm);

    expect(overview.resources.water_source).toBe('rainwater');
    expect(overview.resources.electricity).toBe('solar');
    expect(overview.resources.soil_conditions).toBe('sandy');
  });

  it('includes challenges and urgent need', () => {
    const overview = farmOverviewMethods.buildOverview(baseFarm);

    expect(overview.challenges).toHaveLength(1);
    expect(overview.challenges[0].constraint).toBe('pests');
    expect(overview.urgent_need).toBe('organic_pesticide');
  });

  it('includes features', () => {
    const overview = farmOverviewMethods.buildOverview(baseFarm);

    expect(overview.features).toHaveLength(1);
    expect(overview.features[0].type).toBe('irrigation');
    expect(overview.features[0].status).toBe('installed');
  });

  it('handles empty land use areas', () => {
    const farm = { ...baseFarm, landUseAreas: [] };
    const overview = farmOverviewMethods.buildOverview(farm);

    expect(overview.land_use.total_mapped_sq_ft).toBe(0);
    expect(overview.land_use.areas).toHaveLength(0);
    expect(overview.land_use.percent_cultivated).toBe(0);
  });
});

describe('farmOverviewMethods.buildNeeds', () => {
  const baseFarm: any = {
    id: 'farm-1',
    farmName: 'Green Acres',
    challenges: [
      { constraint: 'pests', urgentNeed: 'organic_pesticide', barrier: 'cost' },
    ],
    resources: { waterSource: null, electricity: 'solar', soilConditions: null },
    followUps: [{ nextAction: 'Apply organic pesticide', status: 'in_progress', notes: 'Farmer requested follow-up' }],
  };

  it('builds needs summary with challenges and follow-up', () => {
    const needs = farmOverviewMethods.buildNeeds(baseFarm);

    expect(needs.farm_id).toBe('farm-1');
    expect(needs.main_limitations).toContain('pests');
    expect(needs.main_limitations).toContain('cost');
    expect(needs.immediate_need).toBe('organic_pesticide');
    expect(needs.underlying_barrier).toBe('cost');
    expect(needs.next_action).toBe('Apply organic pesticide');
    expect(needs.follow_up_status).toBe('in_progress');
    expect(needs.staff_notes).toBe('Farmer requested follow-up');
    expect(needs.next_action_editable).toBe(true);
  });

  it('handles missing resources as limitations', () => {
    const needs = farmOverviewMethods.buildNeeds(baseFarm);
    expect(needs.main_limitations).toContain('water_source');
    expect(needs.main_limitations).toContain('soil_conditions');
  });

  it('handles empty challenges and follow-ups', () => {
    const farm = { ...baseFarm, challenges: [], followUps: [], resources: {} };
    const needs = farmOverviewMethods.buildNeeds(farm);

    expect(needs.main_limitations).toHaveLength(0);
    expect(needs.immediate_need).toBe(null);
    expect(needs.next_action).toBe(null);
    expect(needs.follow_up_status).toBe(null);
  });
});

describe('farmService.createFarm', () => {
  const mockUser = {
    id: 'user-1',
    name: 'Jane Farmer',
    email: 'farmer@example.com',
    phone: '123-456-7890',
  };

  const mockFarm = {
    id: 'farm-1',
    farmerId: 'user-1',
    farmName: 'Green Acres',
    island: 'Grand Bahama',
    settlement: 'Freeport',
    producerType: 'smallholder',
    landAccess: 'own',
    estimatedSize: false,
    mapped: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates farm with all Section 1 fields', async () => {
    (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);
    (prisma.farm.create as jest.Mock).mockResolvedValue(mockFarm);
    (prisma.resource.create as jest.Mock).mockResolvedValue({});
    (prisma.productionStatus.create as jest.Mock).mockResolvedValue({});
    (prisma.goal.create as jest.Mock).mockResolvedValue({});
    (prisma.challenge.create as jest.Mock).mockResolvedValue({});
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue({
      ...mockFarm,
      farmer: mockUser,
      resources: { waterSource: 'rain', waterReliability: 'seasonal', waterStorage: 'tank', electricity: true, soilConditions: 'sandy', landPrepMethod: 'manual', equipmentAccess: 'own' },
      productionStatus: { status: 'active' },
      goals: [{ type: 'expand', description: 'Grow more crops' }],
      challenges: [{ constraint: 'pests', urgentNeed: 'organic_pesticide', barrier: 'cost' }],
      landUseAreas: [],
      features: [],
      photos: [],
      feedback: [],
      followUps: [],
    });

    const result = await farmService.createFarm('user-1', {
      farmer_name: 'Jane Farmer',
      email: 'farmer@example.com',
      phone: '123-456-7890',
      whatsapp_pref: true,
      age_range: '36-45',
      farm_name: 'Green Acres',
      island: 'Grand Bahama',
      settlement: 'Freeport',
      producer_type: 'smallholder',
      land_access: 'own',
      goal: 'expand',
      goal_description: 'Grow more crops',
      production_status: 'active',
      water_source: 'rain',
      water_reliability: 'seasonal',
      water_storage: 'tank',
      electricity: true,
      soil_conditions: 'sandy',
      land_prep_method: 'manual',
      equipment_access: 'own',
      constraint: 'pests',
      urgent_need: 'organic_pesticide',
      barrier: 'cost',
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: {
        name: 'Jane Farmer',
        email: 'farmer@example.com',
        phone: '123-456-7890',
        whatsappPref: true,
        ageRange: '36-45',
      },
    });
    expect(prisma.farm.create).toHaveBeenCalledWith({
      data: {
        farmerId: 'user-1',
        farmName: 'Green Acres',
        island: 'Grand Bahama',
        settlement: 'Freeport',
        producerType: 'smallholder',
        landAccess: 'own',
        estimatedSize: false,
        mapped: false,
      },
    });
    expect(prisma.resource.create).toHaveBeenCalledWith({
      data: {
        farmId: 'farm-1',
        waterSource: 'rain',
        waterReliability: 'seasonal',
        waterStorage: 'tank',
        electricity: true,
        soilConditions: 'sandy',
        landPrepMethod: 'manual',
        equipmentAccess: 'own',
      },
    });
    expect(prisma.productionStatus.create).toHaveBeenCalledWith({
      data: { farmId: 'farm-1', status: 'active' },
    });
    expect(prisma.goal.create).toHaveBeenCalledWith({
      data: { farmId: 'farm-1', type: 'expand', description: 'Grow more crops' },
    });
    expect(prisma.challenge.create).toHaveBeenCalledWith({
      data: {
        farmId: 'farm-1',
        constraint: 'pests',
        urgentNeed: 'organic_pesticide',
        barrier: 'cost',
      },
    });
  });

  it('creates farm with minimal fields (unknown answers skipped)', async () => {
    (prisma.user.update as jest.Mock).mockResolvedValue(mockUser);
    (prisma.farm.create as jest.Mock).mockResolvedValue(mockFarm);
    (prisma.resource.create as jest.Mock).mockResolvedValue({});
    (prisma.productionStatus.create as jest.Mock).mockResolvedValue({});
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue({
      ...mockFarm,
      farmer: mockUser,
      resources: {},
      productionStatus: { status: null },
      goals: [],
      challenges: [],
      landUseAreas: [],
      features: [],
      photos: [],
      feedback: [],
      followUps: [],
    });

    const result = await farmService.createFarm('user-1', {
      farmer_name: 'Jane Farmer',
      phone: '123-456-7890',
    });

    expect(prisma.goal.create).not.toHaveBeenCalled();
    expect(prisma.challenge.create).not.toHaveBeenCalled();
  });
});

describe('farmService.registerPhoto', () => {
  const mockFarm = {
    id: 'farm-1',
    farmerId: 'user-1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a photo after S3 upload', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue(mockFarm);
    (prisma.farmPhoto.create as jest.Mock).mockResolvedValue({
      id: 'photo-1',
      farmId: 'farm-1',
      s3Key: 'farms/farm-1/12345_photo.jpg',
      url: 'https://bucket.s3.amazonaws.com/uploads/farms/farm-1/12345_photo.jpg',
      caption: 'Soil test area',
      uploadedAt: new Date('2026-12-04T10:00:00Z'),
    });

    const result = await farmService.registerPhoto('farm-1', 'user-1', false, {
      s3_key: 'farms/farm-1/12345_photo.jpg',
      caption: 'Soil test area',
    });

    expect(prisma.farmPhoto.create).toHaveBeenCalledWith({
      data: {
        farmId: 'farm-1',
        s3Key: 'farms/farm-1/12345_photo.jpg',
        url: '/uploads/farms/farm-1/12345_photo.jpg',
        caption: 'Soil test area',
      },
    });
    expect(result.photo.id).toBe('photo-1');
    expect(result.photo.s3_key).toBe('farms/farm-1/12345_photo.jpg');
  });

  it('throws FORBIDDEN for non-owner', async () => {
    (prisma.farm.findUnique as jest.Mock).mockResolvedValue({
      ...mockFarm,
      farmerId: 'different-user',
    });

    await expect(
      farmService.registerPhoto('farm-1', 'user-1', false, { s3_key: 'key' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', statusCode: 403 });
  });
});
