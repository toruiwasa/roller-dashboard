'use client';

import { useBookings, useSessions, useRevenue } from '@/hooks/useRoller';

export function StatsCards() {
  const { data: bookings } = useBookings();
  const { data: sessions } = useSessions();
  const { data: revenue } = useRevenue();

  const confirmedBookings =
    bookings?.items.filter((b) => b.status === 'confirmed').length ?? 0;

  const avgOccupancy = sessions?.items.length
    ? Math.round(
        (sessions.items.reduce((sum, s) => sum + s.booked / s.capacity, 0) /
          sessions.items.length) *
          100
      )
    : 0;

  const totalRevenue = revenue?.total
    ? new Intl.NumberFormat('en-AU', {
        style: 'currency',
        currency: 'AUD',
        maximumFractionDigits: 0,
      }).format(revenue.total)
    : '—';

  const stats = [
    { label: 'Confirmed bookings', value: confirmedBookings.toString() },
    { label: 'Avg occupancy', value: `${avgOccupancy}%` },
    { label: 'Revenue (30d)', value: totalRevenue },
    { label: 'Transactions', value: revenue?.transactionCount.toLocaleString() ?? '—' },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '12px',
        marginBottom: '24px',
      }}
    >
      {stats.map((s) => (
        <div
          key={s.label}
          style={{
            background: 'var(--color-background-secondary)',
            borderRadius: '8px',
            padding: '16px',
          }}
        >
          <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', marginBottom: '6px' }}>
            {s.label}
          </p>
          <p style={{ fontSize: '22px', fontWeight: 500 }}>{s.value}</p>
        </div>
      ))}
    </div>
  );
}
