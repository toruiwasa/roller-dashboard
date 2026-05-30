import { describe, it, expect, beforeEach } from 'vitest';
import { faker } from '@faker-js/faker';
import { generateBookings, generateSessions, generateRevenue } from '../generators';

// Reset seed before each test for reproducibility
beforeEach(() => {
  faker.seed(42);
});

// ─── generateBookings ───────────────────────────────────────────────

describe('generateBookings', () => {

  // Equivalence partition: count
  describe('count equivalence partitions', () => {
    it('[boundary] count=0 → items is empty array', () => {
      const result = generateBookings(0);
      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('[boundary] count=1 → items has 1 entry', () => {
      const result = generateBookings(1);
      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('count=20 → items has 20 entries (typical)', () => {
      const result = generateBookings(20);
      expect(result.items).toHaveLength(20);
      expect(result.total).toBe(20);
    });
  });

  // Equivalence partition: status distribution
  describe('status field', () => {
    it('status is one of confirmed / cancelled / pending', () => {
      const result = generateBookings(50);
      const validStatuses = new Set(['confirmed', 'cancelled', 'pending']);
      result.items.forEach((b) => {
        expect(validStatuses.has(b.status)).toBe(true);
      });
    });

    it('confirmed is majority of 50 items (weight=8)', () => {
      const result = generateBookings(50);
      const confirmed = result.items.filter((b) => b.status === 'confirmed').length;
      expect(confirmed).toBeGreaterThan(25); // looser than 80% expectation
    });
  });

  // Equivalence partition: time format
  describe('sessionTime field', () => {
    it('sessionTime is UTC ISO string (trailing Z)', () => {
      const result = generateBookings(5);
      result.items.forEach((b) => {
        expect(b.sessionTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      });
    });

    it('sessionTime is parseable by Date.parse()', () => {
      const result = generateBookings(5);
      result.items.forEach((b) => {
        expect(Number.isNaN(Date.parse(b.sessionTime))).toBe(false);
      });
    });
  });

  // Equivalence partition: currency
  describe('currency field', () => {
    it('currency is always AUD', () => {
      const result = generateBookings(10);
      result.items.forEach((b) => {
        expect(b.currency).toBe('AUD');
      });
    });
  });

  // Boundary analysis: amount
  describe('totalAmount boundary values', () => {
    it('totalAmount is between 55 and 330', () => {
      const result = generateBookings(100);
      result.items.forEach((b) => {
        expect(b.totalAmount).toBeGreaterThanOrEqual(55);
        expect(b.totalAmount).toBeLessThanOrEqual(330);
      });
    });
  });

  // Reproducibility
  describe('reproducibility (fixed seed)', () => {
    it('same seed produces same data', () => {
      faker.seed(42);
      const result1 = generateBookings(3);
      faker.seed(42);
      const result2 = generateBookings(3);
      expect(result1.items[0].id).toBe(result2.items[0].id);
      expect(result1.items[0].guestName).toBe(result2.items[0].guestName);
    });
  });

  // Pagination structure
  describe('PaginatedResponse structure', () => {
    it('returns page=1 and perPage=count', () => {
      const result = generateBookings(20);
      expect(result.page).toBe(1);
      expect(result.perPage).toBe(20);
    });
  });
});

// ─── generateSessions ───────────────────────────────────────────────

describe('generateSessions', () => {

  // Equivalence partition: count
  describe('count equivalence partitions', () => {
    it('[boundary] count=0 → items is empty array', () => {
      const result = generateSessions(0);
      expect(result.items).toHaveLength(0);
    });

    it('[boundary] count=1 → items has 1 entry', () => {
      const result = generateSessions(1);
      expect(result.items).toHaveLength(1);
    });

    it('count=12 → items has 12 entries (typical)', () => {
      const result = generateSessions(12);
      expect(result.items).toHaveLength(12);
    });
  });

  // Equivalence partition: attraction values
  describe('attraction field', () => {
    it('attraction is one of railway / skyway / cableway / walkway', () => {
      const validAttractions = new Set(['railway', 'skyway', 'cableway', 'walkway']);
      const result = generateSessions(12);
      result.items.forEach((s) => {
        expect(validAttractions.has(s.attraction)).toBe(true);
      });
    });
  });

  // Boundary analysis: capacity and booked relationship
  describe('capacity and booked boundary values', () => {
    it('booked is between 0 and capacity', () => {
      const result = generateSessions(50);
      result.items.forEach((s) => {
        expect(s.booked).toBeGreaterThanOrEqual(0);
        expect(s.booked).toBeLessThanOrEqual(s.capacity);
      });
    });

    it('railway capacity is 84', () => {
      // railway is generated at indices 0, 4, 8, ...
      const result = generateSessions(4);
      const railway = result.items.find((s) => s.attraction === 'railway');
      expect(railway?.capacity).toBe(84);
    });

    it('skyway capacity is 36', () => {
      const result = generateSessions(4);
      const skyway = result.items.find((s) => s.attraction === 'skyway');
      expect(skyway?.capacity).toBe(36);
    });

    it('cableway / walkway capacity is 60', () => {
      const result = generateSessions(4);
      const others = result.items.filter(
        (s) => s.attraction === 'cableway' || s.attraction === 'walkway'
      );
      others.forEach((s) => expect(s.capacity).toBe(60));
    });
  });

  // Equivalence partition: startTime format
  describe('startTime field', () => {
    it('startTime is UTC ISO string (trailing Z)', () => {
      const result = generateSessions(5);
      result.items.forEach((s) => {
        expect(s.startTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
      });
    });
  });
});

// ─── generateRevenue ────────────────────────────────────────────────

describe('generateRevenue', () => {

  // Equivalence partition: days
  describe('days equivalence partitions', () => {
    it('[boundary] days=0 → byDay is empty, total=0', () => {
      const result = generateRevenue(0);
      expect(result.byDay).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('[boundary] days=1 → byDay has 1 entry', () => {
      const result = generateRevenue(1);
      expect(result.byDay).toHaveLength(1);
    });

    it('days=30 → byDay has 30 entries (typical)', () => {
      const result = generateRevenue(30);
      expect(result.byDay).toHaveLength(30);
    });
  });

  // Boundary analysis: daily amount
  describe('byDay.amount boundary values', () => {
    it('each day amount is between 5000 and 25000', () => {
      const result = generateRevenue(30);
      result.byDay.forEach((d) => {
        expect(d.amount).toBeGreaterThanOrEqual(5000);
        expect(d.amount).toBeLessThanOrEqual(25000);
      });
    });
  });

  // total calculation accuracy
  describe('total consistency', () => {
    it('total matches sum of byDay amounts (rounded to 2 decimal places)', () => {
      const result = generateRevenue(30);
      const calculated = byDaySum(result.byDay);
      expect(result.total).toBeCloseTo(calculated, 1);
    });

    it('total is rounded to 2 decimal places', () => {
      const result = generateRevenue(30);
      const decimals = result.total.toString().split('.')[1] ?? '';
      expect(decimals.length).toBeLessThanOrEqual(2);
    });
  });

  // date format
  describe('byDay.date format', () => {
    it('date is in YYYY-MM-DD format', () => {
      const result = generateRevenue(30);
      result.byDay.forEach((d) => {
        expect(d.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      });
    });

    it('dates are in ascending order (oldest to newest)', () => {
      const result = generateRevenue(30);
      for (let i = 1; i < result.byDay.length; i++) {
        expect(result.byDay[i].date >= result.byDay[i - 1].date).toBe(true);
      }
    });
  });

  // period consistency
  describe('period consistency', () => {
    it('period.from is earlier than period.to', () => {
      const result = generateRevenue(30);
      expect(result.period.from < result.period.to).toBe(true);
    });

    it('byDay[0].date matches period.from', () => {
      const result = generateRevenue(30);
      expect(result.byDay[0]?.date).toBe(result.period.from);
    });
  });

  // currency
  describe('currency field', () => {
    it('currency is always AUD', () => {
      const result = generateRevenue(30);
      expect(result.currency).toBe('AUD');
    });
  });
});

// ─── Helpers ────────────────────────────────────────────────────────

function byDaySum(byDay: Array<{ date: string; amount: number }>): number {
  return Math.round(byDay.reduce((sum, d) => sum + d.amount, 0) * 100) / 100;
}
