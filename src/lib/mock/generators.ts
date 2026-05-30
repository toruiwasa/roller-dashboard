import { faker } from "@faker-js/faker";
import type {
  RollerBooking,
  RollerSession,
  RollerRevenue,
  PaginatedResponse,
} from "@/types/roller";

const ATTRACTIONS = ["railway", "skyway", "cableway", "walkway"] as const;
const SESSION_NAMES: Record<string, string> = {
  railway: "Blue Mountains Railway",
  skyway: "Blue Mountains Skyway",
  cableway: "Blue Mountains Cableway",
  walkway: "Blue Mountains Walkway",
};

// Fix seed for reproducibility
faker.seed(42);

export function generateBookings(count = 20): PaginatedResponse<RollerBooking> {
  const items: RollerBooking[] = Array.from({ length: count }, () => ({
    id: faker.string.alphanumeric(8).toUpperCase(),
    guestName: faker.person.fullName(),
    email: faker.internet.email(),
    // Generate in UTC to match the real ROLLER API
    sessionTime: faker.date.soon({ days: 3 }).toISOString(),
    ticketCount: faker.number.int({ min: 1, max: 6 }),
    totalAmount: faker.number.float({ min: 55, max: 330, fractionDigits: 2 }),
    currency: "AUD",
    status: faker.helpers.weightedArrayElement([
      { weight: 8, value: "confirmed" },
      { weight: 1, value: "cancelled" },
      { weight: 1, value: "pending" },
    ]),
  }));

  return { items, total: count, page: 1, perPage: count };
}

export function generateSessions(count = 12): PaginatedResponse<RollerSession> {
  const items: RollerSession[] = Array.from({ length: count }, (_, i) => {
    const attraction = ATTRACTIONS[i % ATTRACTIONS.length];
    const capacity =
      attraction === "railway" ? 84 : attraction === "skyway" ? 36 : 60;
    const booked = faker.number.int({ min: 0, max: capacity });

    return {
      id: `sess_${faker.string.alphanumeric(6)}`,
      name: SESSION_NAMES[attraction],
      capacity,
      booked,
      startTime: faker.date.soon({ days: 1 }).toISOString(),
      attraction,
    };
  });

  return { items, total: count, page: 1, perPage: count };
}

export function generateRevenue(days = 30): RollerRevenue {
  const today = new Date();
  const from = new Date(today);
  from.setDate(today.getDate() - days);

  const byDay = Array.from({ length: days }, (_, i) => {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    return {
      date: d.toISOString().split("T")[0],
      amount: faker.number.float({ min: 5000, max: 25000, fractionDigits: 2 }),
    };
  });

  const total = byDay.reduce((sum, d) => sum + d.amount, 0);

  return {
    period: {
      from: from.toISOString().split("T")[0],
      to: today.toISOString().split("T")[0],
    },
    total: Math.round(total * 100) / 100,
    currency: "AUD",
    transactionCount: faker.number.int({ min: 800, max: 3000 }),
    byDay,
  };
}
