import { formatDateYYYYMMDD } from "../src/utils/date";

describe("Format Dates", () => {
  describe("formatDateYYYYMMDD", () => {
    it("formats a standard date correctly", () => {
      const date = new Date("2025-11-16T15:30:00Z");
      expect(formatDateYYYYMMDD(date)).toBe("2025-11-16");
    });

    it("handles single-digit months and days", () => {
      const date = new Date("2025-01-05T08:00:00Z"); // Jan 5
      expect(formatDateYYYYMMDD(date)).toBe("2025-01-05");
    });

    it("always returns a 10-character string", () => {
      const date = new Date("2025-12-31T23:59:59Z");
      const formatted = formatDateYYYYMMDD(date);
      expect(formatted.length).toBe(10);
      expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}$/); // Regex check
    });

    it("works for different timezones without changing the date", () => {
      const date = new Date("2025-11-16T23:00:00-0500"); // EST
      expect(formatDateYYYYMMDD(date)).toBe("2025-11-16");
    });
  });
});
