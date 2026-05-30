import { NextResponse } from 'next/server';
import { generateSessions } from '@/lib/mock/generators';
import {
  PaginatedResponseSchema,
  RollerSessionSchema,
  ApiQuerySchema,
} from '@/types/roller';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = ApiQuerySchema.safeParse(Object.fromEntries(searchParams));

  if (!query.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: query.error.flatten() },
      { status: 400 }
    );
  }

  const raw = generateSessions(query.data.limit);
  const result = PaginatedResponseSchema(RollerSessionSchema).safeParse(raw);

  if (!result.success) {
    console.error('[/api/v1/sessions] Response validation failed:', result.error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }

  return NextResponse.json(result.data);
}
