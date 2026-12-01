import {
    getDayPeriodLabels,
    isTimeRangeDisabled,
    padTimeNumber,
    withTime,
} from "./TimePicker.helpers";

describe("withTime", () => {
    it("keeps the day and replaces the time", () => {
        const result = withTime(new Date(2026, 10, 27, 8, 0, 45), 15, 30);
        expect(result).toEqual(new Date(2026, 10, 27, 15, 30));
    });
});

describe("isTimeRangeDisabled", () => {
    const min = new Date(2026, 10, 27, 14, 26);
    const max = new Date(2026, 10, 27, 18, 0);

    it("disables a range entirely before min", () => {
        expect(
            isTimeRangeDisabled(
                new Date(2026, 10, 27, 13, 0),
                new Date(2026, 10, 27, 13, 59),
                min,
                null,
            ),
        ).toBe(true);
    });

    it("keeps a range that overlaps min", () => {
        expect(
            isTimeRangeDisabled(
                new Date(2026, 10, 27, 14, 0),
                new Date(2026, 10, 27, 14, 59),
                min,
                null,
            ),
        ).toBe(false);
    });

    it("disables a range entirely after max", () => {
        const moment = new Date(2026, 10, 27, 18, 1);
        expect(isTimeRangeDisabled(moment, moment, null, max)).toBe(true);
    });

    it("never disables anything on a later day than min", () => {
        const nextDay = new Date(2026, 10, 28, 0, 0);
        expect(isTimeRangeDisabled(nextDay, nextDay, min, null)).toBe(false);
    });
});

describe("getDayPeriodLabels", () => {
    it.each([
        ["en-US", "AM", "PM"],
        ["ar-EG", "ص", "م"],
    ])("uses the %s words", (locale, am, pm) => {
        expect(getDayPeriodLabels(locale)).toEqual({ am, pm });
    });
});

describe("padTimeNumber", () => {
    it("pads to two digits", () => {
        expect(padTimeNumber(5)).toBe("05");
        expect(padTimeNumber(12)).toBe("12");
    });
});
