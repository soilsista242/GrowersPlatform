// packages/shared/src/types.ts
export type UserRole = 'farmer' | 'staff' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  whatsappPref: boolean;
  role: UserRole;
  createdAt: Date;
}

export type LandAccess = 'own' | 'lease' | 'manage' | 'permission' | 'host';
export type ProducerType = 'smallholder' | 'commercial' | 'backyard' | 'community' | 'institution' | 'other';
export type GoalType = 'start' | 'expand' | 'increase_yield' | 'increase_sales' | 'other';
export type ProductionStatus = 'not_started' | 'active' | 'expanded' | 'idle';
export type WaterSource = 'rain' | 'well' | 'pond' | 'municipal' | 'other';
export type WaterReliability = 'reliable' | 'seasonal' | 'unreliable';
export type LandPrepMethod = 'manual' | 'tractor' | 'animal';
export type EquipmentAccess = 'own' | 'rent' | 'borrow' | 'none';
export type AgeRange = '18-25' | '26-35' | '36-45' | '46-55' | '56-65' | '66+';

export type Barrier = 'cost' | 'access' | 'skills' | 'labor' | 'other';
export type FeatureStatus = 'farmer_reported' | 'staff_observed' | 'verified';
export type FeatureType = 'water' | 'electricity' | 'equipment' | 'access' | 'soil_sampling' | 'problem';
export type ProblemSubType = 'rockiness' | 'flooding' | 'poor_drainage' | 'dry_soil' | 'erosion';
export type LandUseType = 'cultivated' | 'unused_potential' | 'limited_unusable' | 'infrastructure' | 'unclassified';
export type TrainingFormat = 'in_person' | 'online' | 'video' | 'printed';
export type PriceRange = '<$10' | '$10-$25' | '$25-$50' | '$50-$100' | '$100+';
export type FollowUpStatus = 'pending' | 'in_progress' | 'resolved';

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number];
}

export interface GeoJSONPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface FarmFeatureInput {
  type: FeatureType;
  sub_type: ProblemSubType | string | null;
  location: GeoJSONPoint;
  description: string | null;
  status: FeatureStatus;
  photo_url: string | null;
}

export interface LandUseAreaInput {
  type: LandUseType;
  area_sq_ft: number;
  geojson: GeoJSONPolygon;
}

export interface FarmOverview {
  farm: { id: string; name: string | null; island: string | null; settlement: string | null };
  map: { boundary_geojson: GeoJSONPolygon | null; center_lat: number | null; center_lng: number | null; total_acres: number | null; total_sq_ft: number | null };
  land_use: {
    total_mapped_sq_ft: number;
    areas: { type: LandUseType; area_sq_ft: number; percent_of_mapped: number }[];
    percent_cultivated: number;
    percent_unused_potential: number;
    percent_limited_unusable: number;
    percent_infrastructure: number;
    percent_unclassified: number;
  };
  production: { status: ProductionStatus | null; goal: GoalType | null; goal_description: string | null };
  resources: {
    water_source: WaterSource | null;
    water_reliability: WaterReliability | null;
    water_storage: string | null;
    electricity: boolean | null;
    soil_conditions: string | null;
    land_prep_method: LandPrepMethod | null;
    equipment_access: EquipmentAccess | null;
  };
  challenges: { constraint: string | null; urgent_need: string | null; barrier: Barrier | null }[];
  urgent_need: string | null;
  features: { type: FeatureType; sub_type: string | null; status: FeatureStatus; description: string | null }[];
  generated_at: string;
}

export interface FarmNeedsSummary {
  farm_id: string;
  main_limitations: string[];
  immediate_need: string | null;
  underlying_barrier: Barrier | null;
  next_action: string | null;
  next_action_editable: boolean;
  follow_up_status: FollowUpStatus | null;
  staff_notes: string | null;
}
