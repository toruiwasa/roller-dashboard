'use client';

import { useSessions } from '@/hooks/useRoller';
import { toZonedTime, format } from 'date-fns-tz';

const SYDNEY_TZ = 'Australia/Sydney';

const ATTRACTION_LABELS: Record<string, string> = {
  railway: 'Blue Mountains Railway',
  skyway: 'Blue Mountains Skyway',
  cableway: 'Blue Mountains Cableway',
  walkway: 'Blue Mountains Walkway',
};

export function SessionsTable() {
  const { data, isLoading } = useSessions();

  if (isLoading) return <div style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>Loading...</div>;

  return (
    <div
      style={{
        background: 'var(--color-background-primary)',
        border: '0.5px solid var(--color-border-tertiary)',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '24px',
      }}
    >
      <p style={{ fontSize: '13px', fontWeight: 500, marginBottom: '16px' }}>
        Upcoming sessions (Sydney time)
      </p>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '0.5px solid var(--color-border-tertiary)' }}>
            {['Attraction', 'Start time', 'Booked', 'Capacity', 'Occupancy'].map((h) => (
              <th
                key={h}
                style={{
                  padding: '6px 8px',
                  textAlign: 'left',
                  fontWeight: 500,
                  color: 'var(--color-text-secondary)',
                  fontSize: 12,
                }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data?.items.map((s) => {
            const pct = Math.round((s.booked / s.capacity) * 100);
            const sydneyTime = format(
              toZonedTime(new Date(s.startTime), SYDNEY_TZ),
              'MM/dd HH:mm',
              { timeZone: SYDNEY_TZ }
            );
            return (
              <tr
                key={s.id}
                style={{ borderBottom: '0.5px solid var(--color-border-tertiary)' }}
              >
                <td style={{ padding: '10px 8px' }}>{ATTRACTION_LABELS[s.attraction]}</td>
                <td style={{ padding: '10px 8px', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                  {sydneyTime}
                </td>
                <td style={{ padding: '10px 8px' }}>{s.booked}</td>
                <td style={{ padding: '10px 8px' }}>{s.capacity}</td>
                <td style={{ padding: '10px 8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        flex: 1,
                        height: 4,
                        background: 'var(--color-background-secondary)',
                        borderRadius: 99,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: pct > 90 ? 'var(--color-text-danger)' : pct > 70 ? 'var(--color-text-warning)' : '#1D9E75',
                          borderRadius: 99,
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--color-text-secondary)', minWidth: 30 }}>
                      {pct}%
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
