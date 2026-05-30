import { z } from 'zod';

// ─── Zod schema definitions ──────────────────────────────────────────
// Generate types from schemas (not interfaces) to eliminate
// dual type definitions between server and client

export const RollerBookingSchema = z.object({
  id: z.string(),
  guestName: z.string(),
  email: z.string().email(),
  sessionTime: z.string(),        // UTC ISO string
  ticketCount: z.number().int().positive(),
  totalAmount: z.number().positive(),
  currency: z.literal('AUD'),
  status: z.enum(['confirmed', 'cancelled', 'pending']),
});

export const RollerSessionSchema = z.object({
  id: z.string(),
  name: z.string(),
  capacity: z.number().int().positive(),
  booked: z.number().int().min(0),
  startTime: z.string(),          // UTC ISO string
  attraction: z.enum(['railway', 'skyway', 'cableway', 'walkway']),
});

export const RollerRevenueSchema = z.object({
  period: z.object({
    from: z.string(),
    to: z.string(),
  }),
  total: z.number().min(0),
  currency: z.literal('AUD'),
  transactionCount: z.number().int().min(0),
  byDay: z.array(z.object({
    date: z.string(),
    amount: z.number().min(0),
  })),
});

export const RollerTokenResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.literal('Bearer'),
  expires_in: z.number().positive(),
});

export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().int().min(0),
    page: z.number().int().positive(),
    perPage: z.number().int().positive(),
  });

// API query parameter schema
export const ApiQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  page:  z.coerce.number().int().min(1).default(1),
});

// ─── Type exports (auto-generated via z.infer) ───────────────────────
// Keep type names unchanged to avoid breaking existing imports

export type RollerBooking        = z.infer<typeof RollerBookingSchema>;
export type RollerSession        = z.infer<typeof RollerSessionSchema>;
export type RollerRevenue        = z.infer<typeof RollerRevenueSchema>;
export type RollerTokenResponse  = z.infer<typeof RollerTokenResponseSchema>;
export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  perPage: number;
};
export type ApiQuery = z.infer<typeof ApiQuerySchema>;
