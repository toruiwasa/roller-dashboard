import { useQuery } from '@tanstack/react-query';
import { rollerFetch } from '@/lib/roller/client';
import type {
  RollerBooking,
  RollerSession,
  RollerRevenue,
  PaginatedResponse,
} from '@/types/roller';

export function useBookings() {
  return useQuery<PaginatedResponse<RollerBooking>>({
    queryKey: ['bookings'],
    queryFn: () => rollerFetch<PaginatedResponse<RollerBooking>>('/v1/bookings'),
    refetchInterval: 30_000,
  });
}

export function useSessions() {
  return useQuery<PaginatedResponse<RollerSession>>({
    queryKey: ['sessions'],
    queryFn: () => rollerFetch<PaginatedResponse<RollerSession>>('/v1/sessions'),
    refetchInterval: 30_000,
  });
}

export function useRevenue() {
  return useQuery<RollerRevenue>({
    queryKey: ['revenue'],
    queryFn: () => rollerFetch<RollerRevenue>('/v1/revenue'),
    refetchInterval: 60_000,
  });
}
