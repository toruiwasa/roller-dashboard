'use client';

import { useBookings } from '@/hooks/useRoller';
import { toZonedTime, format } from 'date-fns-tz';

const SYDNEY_TZ = 'Australia/Sydney';

const STATUS_STYLES: Record<string, { background: string; color: string }> = {
  confirmed: { background: 'var(--color-background-success)', color: 'var(--color-text-success)' },
  cancelled: { background: 'var(--color-background-danger)', color: 'var(--color-text-danger)' },
  pending: { background: 'var(--color-background-warning)', color: 'var(--color-text-warning)' },
};

export function BookingsList() {
  const { data, isLoading } = useBookings();

  if (isLoading) return <div style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>Loading...</div>;

  return (
    <div
      style={{
        background: 'var(--color-background-primary)',
        border: '0.5px solid var(--color-border-tertiary)',
        borderRadius: '12px',
        padding: '20px',
      }}
    >
      <p style={{ fontSize: '13px', fontWeight: 500, marginBottom: '16px' }}>
        Recent bookings
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {data?.items.slice(0, 10).map((b) => {
          const sydneyTime = format(
            toZonedTime(new Date(b.sessionTime), SYDNEY_TZ),
            'MM/dd HH:mm',
            { timeZone: SYDNEY_TZ }
          );
          const style = STATUS_STYLES[b.status];
          return (
            <div
              key={b.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: '0.5px solid var(--color-border-tertiary)',
                fontSize: 13,
              }}
            >
              <div>
                <p style={{ fontWeight: 500, marginBottom: 2 }}>{b.guestName}</p>
                <p style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                  {sydneyTime} · {b.ticketCount} ticket{b.ticketCount > 1 ? 's' : ''}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>
                  A${b.totalAmount.toFixed(0)}
                </span>
                <span
                  style={{
                    ...style,
                    fontSize: 11,
                    fontWeight: 500,
                    padding: '2px 8px',
                    borderRadius: 99,
                  }}
                >
                  {b.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
