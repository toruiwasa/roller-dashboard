import { describe, it, expect } from "vitest";
import {
  RollerBookingSchema,
  RollerSessionSchema,
  RollerRevenueSchema,
  ApiQuerySchema,
  PaginatedResponseSchema,
} from "../roller";

// Base valid data — individual tests override specific fields
const validBooking = {
  id: "ABC12345",
  guestName: "John Smith",
  email: "john.smith@example.com",
  sessionTime: "2026-05-27T03:00:00.000Z",
  ticketCount: 2,
  totalAmount: 110.0,
  currency: "AUD",
  status: "confirmed",
};

const validSession = {
  id: "sess_abc123",
  name: "Blue Mountains Railway",
  capacity: 84,
  booked: 42,
  startTime: "2026-05-27T01:00:00.000Z",
  attraction: "railway",
};

const validRevenue = {
  period: { from: "2026-04-27", to: "2026-05-27" },
  total: 284750.0,
  currency: "AUD",
  transactionCount: 5183,
  byDay: [
    { date: "2026-04-27", amount: 12483.55 },
    { date: "2026-04-28", amount: 8921.3 },
  ],
};

// ─── RollerBookingSchema ────────────────────────────────────────────

describe("RollerBookingSchema", () => {
  describe("valid input", () => {
    it("accepts valid booking data", () => {
      expect(() => RollerBookingSchema.parse(validBooking)).not.toThrow();
    });
  });

  // Equivalence partition: email
  describe("email field", () => {
    it("valid email → parse succeeds", () => {
      expect(
        RollerBookingSchema.safeParse({
          ...validBooking,
          email: "user@example.com",
        }).success,
      ).toBe(true);
    });

    it("invalid email format → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({
          ...validBooking,
          email: "not-an-email",
        }).success,
      ).toBe(false);
    });

    it("empty email → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, email: "" }).success,
      ).toBe(false);
    });
  });

  // Equivalence partition: status
  describe("status field", () => {
    it.each(["confirmed", "cancelled", "pending"])(
      'status="%s" → parse succeeds',
      (status) => {
        expect(
          RollerBookingSchema.safeParse({ ...validBooking, status }).success,
        ).toBe(true);
      },
    );

    it("unexpected status value → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, status: "refunded" })
          .success,
      ).toBe(false);
    });

    it("empty status → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, status: "" }).success,
      ).toBe(false);
    });
  });

  // Boundary values: ticketCount
  describe("ticketCount field (positive integer)", () => {
    it("[boundary] ticketCount=1 → parse succeeds (minimum positive)", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, ticketCount: 1 })
          .success,
      ).toBe(true);
    });

    it("[boundary] ticketCount=0 → parse fails (violates positive)", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, ticketCount: 0 })
          .success,
      ).toBe(false);
    });

    it("negative ticketCount → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, ticketCount: -1 })
          .success,
      ).toBe(false);
    });

    it("decimal ticketCount → parse fails (violates integer)", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, ticketCount: 1.5 })
          .success,
      ).toBe(false);
    });
  });

  // Boundary values: totalAmount
  describe("totalAmount field (positive)", () => {
    it("[boundary] totalAmount=0.01 → parse succeeds", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, totalAmount: 0.01 })
          .success,
      ).toBe(true);
    });

    it("[boundary] totalAmount=0 → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, totalAmount: 0 })
          .success,
      ).toBe(false);
    });

    it("negative totalAmount → parse fails", () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, totalAmount: -1 })
          .success,
      ).toBe(false);
    });
  });

  // currency
  describe("currency field (literal)", () => {
    it('currency="AUD" → parse succeeds', () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, currency: "AUD" })
          .success,
      ).toBe(true);
    });

    it('currency="USD" → parse fails', () => {
      expect(
        RollerBookingSchema.safeParse({ ...validBooking, currency: "USD" })
          .success,
      ).toBe(false);
    });
  });
});

// ─── RollerSessionSchema ────────────────────────────────────────────

describe("RollerSessionSchema", () => {
  describe("valid input", () => {
    it("accepts valid session data", () => {
      expect(() => RollerSessionSchema.parse(validSession)).not.toThrow();
    });
  });

  // Equivalence partition: attraction
  describe("attraction field", () => {
    it.each(["railway", "skyway", "cableway", "walkway"])(
      'attraction="%s" → parse succeeds',
      (attraction) => {
        expect(
          RollerSessionSchema.safeParse({ ...validSession, attraction })
            .success,
        ).toBe(true);
      },
    );

    it("unexpected attraction value → parse fails", () => {
      expect(
        RollerSessionSchema.safeParse({
          ...validSession,
          attraction: "gondola",
        }).success,
      ).toBe(false);
    });
  });

  // Boundary values: booked
  describe("booked field (min=0)", () => {
    it("[boundary] booked=0 → parse succeeds (minimum)", () => {
      expect(
        RollerSessionSchema.safeParse({ ...validSession, booked: 0 }).success,
      ).toBe(true);
    });

    it("[boundary] booked=-1 → parse fails", () => {
      expect(
        RollerSessionSchema.safeParse({ ...validSession, booked: -1 }).success,
      ).toBe(false);
    });
  });

  // Boundary values: capacity
  describe("capacity field (positive)", () => {
    it("[boundary] capacity=1 → parse succeeds", () => {
      expect(
        RollerSessionSchema.safeParse({ ...validSession, capacity: 1 }).success,
      ).toBe(true);
    });

    it("[boundary] capacity=0 → parse fails", () => {
      expect(
        RollerSessionSchema.safeParse({ ...validSession, capacity: 0 }).success,
      ).toBe(false);
    });
  });
});

// ─── RollerRevenueSchema ────────────────────────────────────────────

describe("RollerRevenueSchema", () => {
  describe("valid input", () => {
    it("accepts valid revenue data", () => {
      expect(() => RollerRevenueSchema.parse(validRevenue)).not.toThrow();
    });
  });

  // Boundary values: total
  describe("total field (min=0)", () => {
    it("[boundary] total=0 → parse succeeds", () => {
      expect(
        RollerRevenueSchema.safeParse({ ...validRevenue, total: 0 }).success,
      ).toBe(true);
    });

    it("[boundary] total=-0.01 → parse fails", () => {
      expect(
        RollerRevenueSchema.safeParse({ ...validRevenue, total: -0.01 })
          .success,
      ).toBe(false);
    });
  });

  // byDay
  describe("byDay field", () => {
    it("empty byDay array → parse succeeds", () => {
      expect(
        RollerRevenueSchema.safeParse({ ...validRevenue, byDay: [] }).success,
      ).toBe(true);
    });

    it("negative byDay amount → parse fails", () => {
      const invalidByDay = [{ date: "2026-04-27", amount: -100 }];
      expect(
        RollerRevenueSchema.safeParse({ ...validRevenue, byDay: invalidByDay })
          .success,
      ).toBe(false);
    });
  });
});

// ─── ApiQuerySchema ─────────────────────────────────────────────────

describe("ApiQuerySchema", () => {
  // Equivalence partition: valid input
  describe("valid input", () => {
    it("omitting limit and page applies defaults", () => {
      const result = ApiQuerySchema.parse({});
      expect(result.limit).toBe(20);
      expect(result.page).toBe(1);
    });

    it('string "20" is coerced to number 20', () => {
      const result = ApiQuerySchema.parse({ limit: "20", page: "2" });
      expect(result.limit).toBe(20);
      expect(result.page).toBe(2);
    });
  });

  // Boundary analysis: limit
  describe("limit field (min=1, max=100)", () => {
    it("[boundary] limit=1 → parse succeeds", () => {
      expect(ApiQuerySchema.safeParse({ limit: "1" }).success).toBe(true);
    });

    it("[boundary] limit=0 → parse fails", () => {
      expect(ApiQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
    });

    it("[boundary] limit=100 → parse succeeds", () => {
      expect(ApiQuerySchema.safeParse({ limit: "100" }).success).toBe(true);
    });

    it("[boundary] limit=101 → parse fails", () => {
      expect(ApiQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
    });

    it("non-numeric limit string → parse fails", () => {
      expect(ApiQuerySchema.safeParse({ limit: "abc" }).success).toBe(false);
    });

    it("decimal limit → parse fails (violates integer)", () => {
      expect(ApiQuerySchema.safeParse({ limit: "1.5" }).success).toBe(false);
    });
  });

  // Boundary analysis: page
  describe("page field (min=1)", () => {
    it("[boundary] page=1 → parse succeeds", () => {
      expect(ApiQuerySchema.safeParse({ page: "1" }).success).toBe(true);
    });

    it("[boundary] page=0 → parse fails", () => {
      expect(ApiQuerySchema.safeParse({ page: "0" }).success).toBe(false);
    });

    it("negative page → parse fails", () => {
      expect(ApiQuerySchema.safeParse({ page: "-1" }).success).toBe(false);
    });
  });
});

// ─── PaginatedResponseSchema ────────────────────────────────────────

describe("PaginatedResponseSchema", () => {
  const BookingListSchema = PaginatedResponseSchema(RollerBookingSchema);

  it("accepts valid paginated data", () => {
    const data = {
      items: [validBooking],
      total: 1,
      page: 1,
      perPage: 20,
    };
    expect(() => BookingListSchema.parse(data)).not.toThrow();
  });

  it("empty items array → parse succeeds", () => {
    const data = { items: [], total: 0, page: 1, perPage: 20 };
    expect(BookingListSchema.safeParse(data).success).toBe(true);
  });

  it("[boundary] total=0 → parse succeeds", () => {
    const data = { items: [], total: 0, page: 1, perPage: 20 };
    expect(BookingListSchema.safeParse(data).success).toBe(true);
  });

  it("[boundary] total=-1 → parse fails", () => {
    const data = { items: [], total: -1, page: 1, perPage: 20 };
    expect(BookingListSchema.safeParse(data).success).toBe(false);
  });

  it("invalid item in items array → parse fails", () => {
    const data = {
      items: [{ ...validBooking, status: "invalid" }],
      total: 1,
      page: 1,
      perPage: 20,
    };
    expect(BookingListSchema.safeParse(data).success).toBe(false);
  });
});
