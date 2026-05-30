import { NextResponse } from 'next/server';
import { generateRevenue } from '@/lib/mock/generators';
import { RollerRevenueSchema, ApiQuerySchema } from '@/types/roller';
import { z } from 'zod';

// Revenue uses a days param, so extend ApiQuerySchema
const RevenueQuerySchema = ApiQuerySchema.extend({
  days: z.coerce.number().int().min(1).max(365).default(30),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = RevenueQuerySchema.safeParse(Object.fromEntries(searchParams));

  if (!query.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: query.error.flatten() },
      { status: 400 }
    );
  }

  const raw = generateRevenue(query.data.days);
  const result = RollerRevenueSchema.safeParse(raw);

  if (!result.success) {
    console.error('[/api/v1/revenue] Response validation failed:', result.error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }

  return NextResponse.json(result.data);
}
