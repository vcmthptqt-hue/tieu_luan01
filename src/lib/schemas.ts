import { z } from 'zod';

export const GraphNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  shortLabel: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  heuristic: z.number().nonnegative().optional(),
  linkedPoiId: z.string().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  description: z.string().optional(),
  area: z.string().optional(),
});

export const GraphEdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  distanceMeters: z.number().nonnegative(),
  estimatedDurationSeconds: z.number().nonnegative(),
  directed: z.boolean(),
  roadName: z.string().optional(),
  geometry: z.array(z.tuple([z.number(), z.number()])).optional(),
  source: z.string(),
});

export const GraphDatasetSchema = z.object({
  id: z.string().min(1),
  mode: z.enum(['academic', 'extended']),
  title: z.string().min(1),
  subtitle: z.string(),
  dataStatus: z.enum(['verified', 'demo', 'unavailable', 'live']),
  sourceLabel: z.string(),
  lastUpdated: z.string(),
  defaultStart: z.string().min(1),
  defaultGoal: z.string().min(1),
  nodes: z.array(GraphNodeSchema).min(1),
  edges: z.array(GraphEdgeSchema),
});
