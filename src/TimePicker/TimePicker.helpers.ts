import { resolveLocale } from "../Calendar/Calendar.helpers";

export const withTime = (date: Date, hours: number, minutes: number) =>
    new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
        hours,
        minutes,
    );

export const isTimeRangeDisabled = (
    start: Date,
    end: Date,
    min?: Date | null,
    max?: Date | null,
) => (min != null && end < min) || (max != null && start > max);

export const getDayPeriodLabels = (locale?: string) => {
    const formatter = new Intl.DateTimeFormat(resolveLocale(locale), {
        hour: "numeric",
        hourCycle: "h12",
    });
    const findDayPeriod = (hours: number, fallback: string) =>
        formatter
            .formatToParts(new Date(2026, 0, 1, hours))
            .find((part) => part.type === "dayPeriod")?.value ?? fallback;

    return { am: findDayPeriod(3, "AM"), pm: findDayPeriod(15, "PM") };
};

export const padTimeNumber = (value: number) => String(value).padStart(2, "0");
