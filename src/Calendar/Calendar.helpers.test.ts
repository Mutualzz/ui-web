import {
    addDays,
    addMonths,
    clampDate,
    formatDateTimeValue,
    getLocaleHourCycle,
    getLocaleWeekStart,
    getMonthGrid,
    getMonthLabels,
    getWeekdayLabels,
    isDayDisabled,
    isSameDay,
    parseDateTimeValue,
    resolveLocale,
} from "./Calendar.helpers";

describe("resolveLocale", () => {
    it("canonicalises a valid tag", () => {
        expect(resolveLocale("EN-us")).toBe("en-US");
    });

    it("falls back to the system locale for a malformed tag", () => {
        const systemLocale = new Intl.DateTimeFormat().resolvedOptions().locale;
        expect(resolveLocale("not a locale!!")).toBe(systemLocale);
    });
});

describe("locale defaults", () => {
    it.each([
        ["en-US", 0],
        ["en-GB", 1],
        ["de", 1],
        ["ar-EG", 6],
    ])("week starts for %s on weekday %i", (locale, expectedWeekday) => {
        expect(getLocaleWeekStart(locale)).toBe(expectedWeekday);
    });

    it.each([
        ["en-US", "h12"],
        ["de", "h23"],
        ["ja", "h23"],
    ])("hour cycle for %s is %s", (locale, expectedCycle) => {
        expect(getLocaleHourCycle(locale)).toBe(expectedCycle);
    });
});

describe("labels", () => {
    it("rotates weekday labels to the week start", () => {
        const sundayFirst = getWeekdayLabels("en-US", 0);
        const mondayFirst = getWeekdayLabels("en-US", 1);
        expect(sundayFirst[0]).toEqual({ narrow: "S", long: "Sunday" });
        expect(mondayFirst[0]).toEqual({ narrow: "M", long: "Monday" });
        expect(mondayFirst[6].long).toBe("Sunday");
    });

    it("names months in the requested language", () => {
        expect(getMonthLabels("en-US")[0]).toBe("January");
        expect(getMonthLabels("de")[2]).toBe("März");
    });
});

describe("getMonthGrid", () => {
    it("always returns six weeks of seven days", () => {
        const weeks = getMonthGrid(2026, 1, 0);
        expect(weeks).toHaveLength(6);
        weeks.forEach((week) => expect(week).toHaveLength(7));
    });

    it("starts on the 1st when the month begins on the week start", () => {
        const weeks = getMonthGrid(2026, 10, 0);
        expect(formatDateTimeValue(weeks[0][0], "date")).toBe("2026-11-01");
    });

    it("pads with days from the previous month for a Monday start", () => {
        const weeks = getMonthGrid(2026, 10, 1);
        expect(formatDateTimeValue(weeks[0][0], "date")).toBe("2026-10-26");
        expect(formatDateTimeValue(weeks[5][6], "date")).toBe("2026-12-06");
    });
});

describe("date math", () => {
    it("clamps the day when the target month is shorter", () => {
        const januaryThirtyFirst = new Date(2026, 0, 31, 9, 15);
        expect(
            formatDateTimeValue(
                addMonths(januaryThirtyFirst, 1),
                "datetime-local",
            ),
        ).toBe("2026-02-28T09:15");
        expect(
            formatDateTimeValue(addMonths(new Date(2028, 0, 31), 1), "date"),
        ).toBe("2028-02-29");
    });

    it("moves across year boundaries", () => {
        expect(
            formatDateTimeValue(addMonths(new Date(2026, 0, 15), -1), "date"),
        ).toBe("2025-12-15");
        expect(
            formatDateTimeValue(addDays(new Date(2026, 11, 31), 1), "date"),
        ).toBe("2027-01-01");
    });

    it("compares calendar days, ignoring the time", () => {
        expect(
            isSameDay(
                new Date(2026, 10, 27, 0, 0),
                new Date(2026, 10, 27, 23, 59),
            ),
        ).toBe(true);
    });

    it("keeps the min day enabled even when min has a later time", () => {
        const min = new Date(2026, 10, 27, 14, 30);
        expect(isDayDisabled(new Date(2026, 10, 27), min, null)).toBe(false);
        expect(isDayDisabled(new Date(2026, 10, 26), min, null)).toBe(true);
    });

    it("disables days after max", () => {
        const max = new Date(2026, 10, 27);
        expect(isDayDisabled(new Date(2026, 10, 28), null, max)).toBe(true);
        expect(isDayDisabled(new Date(2026, 10, 27, 23, 0), null, max)).toBe(
            false,
        );
    });

    it("clamps a full timestamp into range", () => {
        const min = new Date(2026, 10, 27, 14, 30);
        const max = new Date(2026, 11, 1);
        expect(clampDate(new Date(2026, 10, 27, 9, 0), min, max)).toEqual(min);
        expect(clampDate(new Date(2027, 0, 1), min, max)).toEqual(max);
        const inside = new Date(2026, 10, 28);
        expect(clampDate(inside, min, max)).toBe(inside);
    });
});

describe("parseDateTimeValue", () => {
    it.each([
        ["2026-11-27", "date", "2026-11-27"],
        ["2026-11-27T14:30", "datetime-local", "2026-11-27T14:30"],
        ["2026-11-27T14:30:45", "datetime-local", "2026-11-27T14:30"],
        ["2026-11-27T14:30:45.123", "datetime-local", "2026-11-27T14:30"],
        ["0050-03-01", "date", "0050-03-01"],
    ] as const)("parses %s as %s", (value, type, expected) => {
        expect(formatDateTimeValue(parseDateTimeValue(value, type), type)).toBe(
            expected,
        );
    });

    it.each([
        ["", "date"],
        ["2026-02-31", "date"],
        ["2026-13-01", "date"],
        ["26-11-27", "date"],
        ["2026/11/27", "date"],
        ["2026-11-27", "datetime-local"],
        ["2026-11-27T24:00", "datetime-local"],
        ["2026-11-27T12:60", "datetime-local"],
        ["9:30", "time"],
    ] as const)("rejects %j for %s", (value, type) => {
        expect(parseDateTimeValue(value, type)).toBeNull();
    });

    it("uses the reference date for time values", () => {
        const parsed = parseDateTimeValue(
            "08:05",
            "time",
            new Date(2026, 4, 3),
        );
        expect(formatDateTimeValue(parsed, "datetime-local")).toBe(
            "2026-05-03T08:05",
        );
    });

    it("handles null and undefined", () => {
        expect(parseDateTimeValue(null, "date")).toBeNull();
        expect(parseDateTimeValue(undefined, "date")).toBeNull();
    });
});

describe("formatDateTimeValue", () => {
    it("returns an empty string for missing or invalid dates", () => {
        expect(formatDateTimeValue(null, "date")).toBe("");
        expect(formatDateTimeValue(new Date(Number.NaN), "date")).toBe("");
    });

    it("formats each type", () => {
        const date = new Date(2026, 0, 5, 7, 3);
        expect(formatDateTimeValue(date, "date")).toBe("2026-01-05");
        expect(formatDateTimeValue(date, "time")).toBe("07:03");
        expect(formatDateTimeValue(date, "datetime-local")).toBe(
            "2026-01-05T07:03",
        );
    });
});
