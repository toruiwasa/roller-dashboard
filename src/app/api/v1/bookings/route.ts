import { NextResponse } from 'next/server';
import { generateBookings } from '@/lib/mock/generators';
import {
  PaginatedResponseSchema,
  RollerBookingSchema,
  ApiQuerySchema,
} from '@/types/roller';

export async function GET(req: Request) {
  // Validate query parameters
  const { searchParams } = new URL(req.url);
  const query = ApiQuerySchema.safeParse(Object.fromEntries(searchParams));

  if (!query.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: query.error.flatten() },
      { status: 400 }
    );
  }

  // Validate response
  const raw = generateBookings(query.data.limit);
  const result = PaginatedResponseSchema(RollerBookingSchema).safeParse(raw);

  if (!result.success) {
    console.error('[/api/v1/bookings] Response validation failed:', result.error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }

  return NextResponse.json(result.data);
}
