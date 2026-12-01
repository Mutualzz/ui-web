import {
    formatDateTimeValue,
    getLocaleHourCycle,
} from "../Calendar/Calendar.helpers";
import type { DateTimeType } from "../Calendar/Calendar.types";
import {
    createDisplayFormatter,
    parseDisplayValue,
} from "./InputDateTime.helpers";

const parseTyped = (text: string, type: DateTimeType, locale: string) => {
    const hourCycle = getLocaleHourCycle(locale);
    const formatter = createDisplayFormatter(locale, type, hourCycle);
    return formatDateTimeValue(
        parseDisplayValue(text, formatter, type, hourCycle),
        type,
    );
};

describe("createDisplayFormatter", () => {
    const sample = new Date(2026, 10, 27, 15, 30);

    it.each([
        ["en-US", "date", "11/27/2026"],
        ["de", "date", "27.11.2026"],
        ["ja", "date", "2026/11/27"],
        ["en-US", "datetime-local", "11/27/2026, 03:30 PM"],
        ["de", "datetime-local", "27.11.2026, 15:30"],
        ["en-US", "time", "03:30 PM"],
    ] as const)("formats %s %s as %s", (locale, type, expected) => {
        const formatter = createDisplayFormatter(
            locale,
            type,
            getLocaleHourCycle(locale),
        );
        expect(formatter.format(sample)).toBe(expected);
    });

    it("always uses latin digits", () => {
        const formatter = createDisplayFormatter("ar-EG", "date", "h12");
        expect(formatter.format(sample)).toMatch(/27.*11.*2026/);
    });

    it("lets hourCycle override the locale", () => {
        expect(
            createDisplayFormatter("en-US", "time", "h23").format(sample),
        ).toBe("15:30");
    });
});

describe("parseDisplayValue", () => {
    it.each([
        ["3/15/2026", "date", "en-US", "2026-03-15"],
        ["03-15-2026", "date", "en-US", "2026-03-15"],
        ["15.3.2026", "date", "de", "2026-03-15"],
        ["2026/3/15", "date", "ja", "2026-03-15"],
        ["12/25/2026 3:30 pm", "datetime-local", "en-US", "2026-12-25T15:30"],
        ["12/25/2026 15:30", "datetime-local", "en-US", "2026-12-25T15:30"],
        ["12/25/2026 12:00 am", "datetime-local", "en-US", "2026-12-25T00:00"],
        ["12/25/2026 12:00 pm", "datetime-local", "en-US", "2026-12-25T12:00"],
        ["25.12.2026 15:30", "datetime-local", "de", "2026-12-25T15:30"],
        ["2026. 12. 25. PM 3:30", "datetime-local", "ko", "2026-12-25T15:30"],
        ["2026. 12. 25. 오후 3:30", "datetime-local", "ko", "2026-12-25T15:30"],
        ["2026. 12. 25. 오전 3:30", "datetime-local", "ko", "2026-12-25T03:30"],
        ["25/12/2026 3:30 م", "datetime-local", "ar-EG", "2026-12-25T15:30"],
        ["21:05", "time", "de", "21:05"],
    ] as const)("reads %j (%s, %s) as %s", (text, type, locale, expected) => {
        expect(parseTyped(text, type, locale)).toBe(expected);
    });

    it("reads a time-only value onto today's date", () => {
        expect(parseTyped("9:05 pm", "time", "en-US")).toBe("21:05");
    });

    it.each([
        ["2/31/2026", "date", "en-US"],
        ["3/15/26", "date", "en-US"],
        ["3/15", "date", "en-US"],
        ["hello", "date", "en-US"],
        ["12/25/2026", "datetime-local", "en-US"],
        ["12/25/2026 25:00", "datetime-local", "de"],
    ] as const)("rejects %j (%s, %s)", (text, type, locale) => {
        expect(parseTyped(text, type, locale)).toBe("");
    });
});
