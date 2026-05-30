import { StatsCards } from '@/components/dashboard/StatsCards';
import { RevenueChart } from '@/components/dashboard/RevenueChart';
import { SessionsTable } from '@/components/dashboard/SessionsTable';
import { BookingsList } from '@/components/dashboard/BookingsList';

export default function DashboardPage() {
  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 20, fontWeight: 500, marginBottom: 4 }}>
          Operations dashboard
        </h1>
        <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Blue Mountains Adventure Park · Blue Mountains · data via ROLLER API (mock)
        </p>
      </div>

      <StatsCards />
      <RevenueChart />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
          gap: 20,
        }}
      >
        <SessionsTable />
        <BookingsList />
      </div>
    </main>
  );
}
