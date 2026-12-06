import { z } from 'zod';

export const taskInputSchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().max(5000).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  estimatedMinutes: z.number().int().min(1).max(1440).optional(),
  deadline: z.iso.datetime().nullable().optional(),
}).strict();

export const taskUpdateSchema = taskInputSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: 'Provide at least one task field to update' },
);

export const taskCompletionSchema = z.object({
  action: z.enum(['COMPLETED', 'REOPENED']),
}).strict();

export const minuteOfDaySchema = z.number().int().min(0).max(1439);
export const routineActivitySchema = z.object({
  title: z.string().trim().min(1).max(255),
  category: z.string().trim().min(1).max(80),
  weekday: z.number().int().min(0).max(6),
  startMinute: minuteOfDaySchema,
  endMinute: z.number().int().min(1).max(1440),
  isFixed: z.boolean(),
  skipsThirdSaturday: z.boolean().optional(),
}).refine((value) => value.endMinute > value.startMinute, {
  message: 'endMinute must be after startMinute', path: ['endMinute'],
});

export const routineBlockSchema = z.object({
  title: z.string().trim().min(1).max(255),
  category: z.string().trim().min(1).max(80),
  startMinute: minuteOfDaySchema,
  endMinute: z.number().int().min(1).max(1440).nullable(),
  blockType: z.enum(['FIXED_EVENT', 'TASK', 'BREAK', 'FREE_TIME']),
  sortOrder: z.number().int().nonnegative(),
}).refine((value) => value.endMinute === null || value.endMinute > value.startMinute, {
  message: 'endMinute must be after startMinute when a block has a defined end', path: ['endMinute'],
});

export const timedEventSchema = z.object({
  title: z.string().trim().min(1).max(255),
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
}).refine((value) => Date.parse(value.endAt) > Date.parse(value.startAt), {
  message: 'endAt must be after startAt', path: ['endAt'],
});

export const scheduleBlockSchema = z.object({
  title: z.string().trim().min(1).max(255),
  itemType: z.enum(['FIXED_EVENT', 'TASK', 'BREAK', 'FREE_TIME']),
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
}).refine((value) => Date.parse(value.endAt) > Date.parse(value.startAt), {
  message: 'endAt must be after startAt', path: ['endAt'],
});

export const behaviorPatternSchema = z.object({
  patternKey: z.string().trim().min(1).max(120),
  preferredStartMinute: minuteOfDaySchema.optional(),
  averageDurationMinutes: z.number().int().positive().max(1440).optional(),
  durationMultiplier: z.number().positive().max(20).default(1),
  confidence: z.number().min(0).max(1).default(0),
  sampleCount: z.number().int().nonnegative().default(0),
});

export type ValidatedTaskInput = z.infer<typeof taskInputSchema>;
