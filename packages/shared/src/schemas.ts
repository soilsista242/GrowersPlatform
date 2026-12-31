// packages/shared/src/schemas.ts
import { z } from 'zod';

export const AgeRangeSchema = z.enum(['18-25','26-35','36-45','46-55','56-65','66+']);
export const LandAccessSchema = z.enum(['own','lease','manage','permission','host']);
export const ProducerTypeSchema = z.enum(['smallholder','commercial','backyard','community','institution','other']);
export const GoalTypeSchema = z.enum(['start','expand','increase_yield','increase_sales','other']);
export const ProductionStatusSchema = z.enum(['not_started','active','expanded','idle']);
export const WaterSourceSchema = z.enum(['rain','well','pond','municipal','other']);
export const WaterReliabilitySchema = z.enum(['reliable','seasonal','unreliable']);
export const LandPrepMethodSchema = z.enum(['manual','tractor','animal']);
export const EquipmentAccessSchema = z.enum(['own','rent','borrow','none']);
export const BarrierSchema = z.enum(['cost','access','skills','labor','other']);
export const FeatureStatusSchema = z.enum(['farmer_reported','staff_observed','verified']);
export const FeatureTypeSchema = z.enum(['water','electricity','equipment','access','soil_sampling','problem']);
export const ProblemSubTypeSchema = z.enum(['rockiness','flooding','poor_drainage','dry_soil','erosion']);
export const LandUseTypeSchema = z.enum(['cultivated','unused_potential','limited_unusable','infrastructure','unclassified']);
export const TrainingFormatSchema = z.enum(['in_person','online','video','printed']);
export const PriceRangeSchema = z.enum(['<$10','$10-$25','$25-$50','$50-$100','$100+']);
export const FollowUpStatusSchema = z.enum(['pending','in_progress','resolved']);

// GeoJSON
export const GeoJSONPointSchema = z.object({
  type: z.literal('Point'),
  coordinates: z.tuple([z.number(), z.number()]),
});
export const GeoJSONPolygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z.array(z.array(z.tuple([z.number(), z.number()]))),
});

// Farm essential info (Section 1)
export const CreateFarmSchema = z.object({
  farmer_name: z.string().min(1, 'Farmer name is required'),
  email: z.string().email().optional().nullable(),
  phone: z.string().min(1, 'Phone is required'),
  whatsapp_pref: z.boolean().optional(),
  age_range: AgeRangeSchema.nullable().optional(),
  farm_name: z.string().optional().nullable(),
  island: z.string().optional().nullable(),
  settlement: z.string().optional().nullable(),
  producer_type: ProducerTypeSchema.nullable().optional(),
  land_access: LandAccessSchema.nullable().optional(),
  goal: GoalTypeSchema.nullable().optional(),
  goal_description: z.string().optional().nullable(),
  production_status: ProductionStatusSchema.nullable().optional(),
  water_source: WaterSourceSchema.nullable().optional(),
  water_reliability: WaterReliabilitySchema.nullable().optional(),
  water_storage: z.string().optional().nullable(),
  electricity: z.boolean().optional().nullable(),
  soil_conditions: z.string().optional().nullable(),
  land_prep_method: LandPrepMethodSchema.nullable().optional(),
  equipment_access: EquipmentAccessSchema.nullable().optional(),
  constraint: z.string().optional().nullable(),
  urgent_need: z.string().optional().nullable(),
  barrier: BarrierSchema.nullable().optional(),
  estimated_size: z.boolean().optional(),
});

// Boundary
export const SaveBoundarySchema = z.object({
  geojson: GeoJSONPolygonSchema,
  total_acres: z.number().positive().optional().nullable(),
  total_sq_ft: z.number().positive().optional().nullable(),
  estimated_size: z.boolean().optional(),
  center_lat: z.number().optional().nullable(),
  center_lng: z.number().optional().nullable(),
});

// Land-use areas
export const LandUseAreaSchema = z.object({
  type: LandUseTypeSchema,
  area_sq_ft: z.number().nonnegative(),
  geojson: GeoJSONPolygonSchema,
});
export const SaveAreasSchema = z.object({
  areas: z.array(LandUseAreaSchema),
});

// Features
export const FarmFeatureSchema = z.object({
  type: FeatureTypeSchema,
  sub_type: ProblemSubTypeSchema.nullable().optional(),
  location: GeoJSONPointSchema,
  description: z.string().optional().nullable(),
  status: FeatureStatusSchema.optional(),
  photo_url: z.string().url().optional().nullable(),
});
export const SaveFeaturesSchema = z.object({
  features: z.array(FarmFeatureSchema),
});

// Photo upload initiation
export const InitiatePhotoSchema = z.object({
  filename: z.string().min(1),
  content_type: z.string().min(1),
  caption: z.string().optional().nullable(),
});

// Feedback (Section 4)
export const FeedbackSchema = z.object({
  overview_usefulness: z.number().int().min(1).max(5),
  most_useful: z.string().optional().nullable(),
  unclear: z.string().optional().nullable(),
  incorrect: z.string().optional().nullable(),
  missing: z.string().optional().nullable(),
  top3_features: z.array(z.string()).max(3, 'Maximum 3 features'),
  interested_in_trials: z.boolean().optional().nullable(),
  training_wanted: z.string().optional().nullable(),
  training_format: TrainingFormatSchema.nullable().optional(),
  willing_to_pay: z.boolean().optional().nullable(),
  price_range: PriceRangeSchema.nullable().optional(),
  payment_value_explanation: z.string().optional().nullable(),
  anonymized_reporting_opt_in: z.boolean(),
});

// Follow-up (staff)
export const FollowUpSchema = z.object({
  next_action: z.string().optional().nullable(),
  status: FollowUpStatusSchema,
  notes: z.string().optional().nullable(),
});

// AI
export const AIChatSchema = z.object({
  message: z.string().min(1),
  farm_id: z.string().uuid().optional().nullable(),
  context: z.record(z.string(), z.any()).optional().nullable(),
});
export const AIAnalyzePhotoSchema = z.object({
  photo_url: z.string().url(),
  farm_id: z.string().uuid(),
});
export const AISummarizeFeedbackSchema = z.object({
  farm_ids: z.array(z.string().uuid()),
});
export const AISuggestNextActionSchema = z.object({
  farm_id: z.string().uuid(),
});

// Export
export const ExportSchema = z.object({
  format: z.enum(['csv','json']).default('json'),
  include_pii: z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]).default(false),
});

export type CreateFarmInput = z.infer<typeof CreateFarmSchema>;
export type SaveBoundaryInput = z.infer<typeof SaveBoundarySchema>;
export type SaveAreasInput = z.infer<typeof SaveAreasSchema>;
export type SaveFeaturesInput = z.infer<typeof SaveFeaturesSchema>;
export type FeedbackInput = z.infer<typeof FeedbackSchema>;
export type FollowUpInput = z.infer<typeof FollowUpSchema>;
export type AIChatInput = z.infer<typeof AIChatSchema>;
export type ExportInput = z.infer<typeof ExportSchema>;
