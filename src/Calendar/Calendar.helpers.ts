import type { CSSObject, Theme } from "@emotion/react";
import type { Color, ColorLike } from "@mutualzz/ui-core";
import { resolveColorTokens } from "@mutualzz/ui-core";
import type {
    CalendarView,
    DateTimeType,
    HourCycle,
    WeekdayIndex,
} from "./Calendar.types";

const daysPerWeek = 7;
const weeksInGrid = 6;
const monthsPerYear = 12;
const referenceSundayYear = 2023;

const padNumber = (value: number, length = 2) =>
    String(value).padStart(length, "0");

const getDefaultLocale = () =>
    new Intl.DateTimeFormat().resolvedOptions().locale;

export const resolveLocale = (locale?: string) => {
    if (!locale) return getDefaultLocale();
    try {
        return Intl.getCanonicalLocales(locale)[0] ?? getDefaultLocale();
    } catch {
        return getDefaultLocale();
    }
};

interface LocaleWeekInfo {
    firstDay: number;
}

type LocaleWithWeekInfo = Intl.Locale & {
    getWeekInfo?: () => LocaleWeekInfo;
    weekInfo?: LocaleWeekInfo;
};

export const getLocaleWeekStart = (locale?: string): WeekdayIndex => {
    const intlLocale = new Intl.Locale(
        resolveLocale(locale),
    ) as LocaleWithWeekInfo;
    const weekInfo = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;
    if (!weekInfo) return 0;
    return (weekInfo.firstDay % daysPerWeek) as WeekdayIndex;
};

export const getLocaleHourCycle = (locale?: string): HourCycle => {
    const { hourCycle } = new Intl.DateTimeFormat(resolveLocale(locale), {
        hour: "numeric",
    }).resolvedOptions();
    return hourCycle === "h11" || hourCycle === "h12" ? "h12" : "h23";
};

export const getWeekdayLabels = (
    locale: string | undefined,
    weekStartsOn: WeekdayIndex,
) => {
    const resolvedLocale = resolveLocale(locale);
    const narrowFormatter = new Intl.DateTimeFormat(resolvedLocale, {
        weekday: "narrow",
    });
    const longFormatter = new Intl.DateTimeFormat(resolvedLocale, {
        weekday: "long",
    });

    return Array.from({ length: daysPerWeek }, (_value, index) => {
        const weekday = (weekStartsOn + index) % daysPerWeek;
        const referenceDate = new Date(referenceSundayYear, 0, 1 + weekday);
        return {
            narrow: narrowFormatter.format(referenceDate),
            long: longFormatter.format(referenceDate),
        };
    });
};

export const getMonthLabels = (
    locale?: string,
    monthFormat: "long" | "short" = "long",
) => {
    const formatter = new Intl.DateTimeFormat(resolveLocale(locale), {
        month: monthFormat,
    });
    return Array.from({ length: monthsPerYear }, (_value, month) =>
        formatter.format(new Date(referenceSundayYear, month, 1)),
    );
};

export const formatMonthYear = (date: Date, locale?: string) =>
    new Intl.DateTimeFormat(resolveLocale(locale), {
        month: "long",
        year: "numeric",
    }).format(date);

export const getDaysInMonth = (year: number, month: number) =>
    new Date(year, month + 1, 0).getDate();

export const getMonthGrid = (
    year: number,
    month: number,
    weekStartsOn: WeekdayIndex,
) => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const leadingDays =
        (firstWeekday - weekStartsOn + daysPerWeek) % daysPerWeek;

    return Array.from({ length: weeksInGrid }, (_week, weekIndex) =>
        Array.from(
            { length: daysPerWeek },
            (_day, dayIndex) =>
                new Date(
                    year,
                    month,
                    1 - leadingDays + weekIndex * daysPerWeek + dayIndex,
                ),
        ),
    );
};

export const addDays = (date: Date, amount: number) =>
    new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() + amount,
        date.getHours(),
        date.getMinutes(),
    );

export const addMonths = (date: Date, amount: number) => {
    const target = new Date(
        date.getFullYear(),
        date.getMonth() + amount,
        1,
        date.getHours(),
        date.getMinutes(),
    );
    const lastDay = getDaysInMonth(target.getFullYear(), target.getMonth());
    target.setDate(Math.min(date.getDate(), lastDay));
    return target;
};

const toDayKey = (date: Date) =>
    date.getFullYear() * 10000 + date.getMonth() * 100 + date.getDate();

export const isSameDay = (first: Date, second: Date) =>
    toDayKey(first) === toDayKey(second);

export const isSameMonth = (first: Date, second: Date) =>
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth();

export const isDayDisabled = (
    day: Date,
    min?: Date | null,
    max?: Date | null,
) =>
    (min != null && toDayKey(day) < toDayKey(min)) ||
    (max != null && toDayKey(day) > toDayKey(max));

export const yearsPerPage = 12;

export const getYearPageStart = (year: number) =>
    Math.floor(year / yearsPerPage) * yearsPerPage;

export const viewStepInMonths: Record<CalendarView, number> = {
    day: 1,
    month: monthsPerYear,
    year: monthsPerYear * yearsPerPage,
};

export const getViewRange = (view: CalendarView, anchor: Date) => {
    const year = anchor.getFullYear();
    if (view === "day") {
        return {
            start: new Date(year, anchor.getMonth(), 1),
            end: new Date(year, anchor.getMonth() + 1, 0),
        };
    }
    const firstYear = view === "month" ? year : getYearPageStart(year);
    const lastYear = view === "month" ? year : firstYear + yearsPerPage - 1;
    return {
        start: new Date(firstYear, 0, 1),
        end: new Date(lastYear, monthsPerYear, 0),
    };
};

export const isInViewRange = (date: Date, view: CalendarView, anchor: Date) => {
    const { start, end } = getViewRange(view, anchor);
    return !isDayDisabled(date, start, end);
};

export const isRangeDisabled = (
    start: Date,
    end: Date,
    min?: Date | null,
    max?: Date | null,
) => isDayDisabled(end, min, null) || isDayDisabled(start, null, max);

export const clampDate = (date: Date, min?: Date | null, max?: Date | null) => {
    if (min && date < min) return new Date(min);
    if (max && date > max) return new Date(max);
    return date;
};

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const timePattern = /^(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;

const parseDatePart = (value: string) => {
    const match = datePattern.exec(value);
    if (!match) return null;
    return {
        year: Number(match[1]),
        month: Number(match[2]) - 1,
        day: Number(match[3]),
    };
};

const parseTimePart = (value: string) => {
    const match = timePattern.exec(value);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return { hours, minutes };
};

const buildDate = (
    year: number,
    month: number,
    day: number,
    hours = 0,
    minutes = 0,
) => {
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month, day);
    date.setHours(hours, minutes, 0, 0);
    const isRealDay =
        date.getFullYear() === year &&
        date.getMonth() === month &&
        date.getDate() === day;
    return isRealDay ? date : null;
};

export const parseDateTimeValue = (
    value: string | null | undefined,
    type: DateTimeType,
    referenceDate = new Date(),
) => {
    if (!value) return null;

    if (type === "time") {
        const time = parseTimePart(value);
        if (!time) return null;
        return buildDate(
            referenceDate.getFullYear(),
            referenceDate.getMonth(),
            referenceDate.getDate(),
            time.hours,
            time.minutes,
        );
    }

    const [datePart = "", timePart] = value.split("T");
    const date = parseDatePart(datePart);
    if (!date) return null;
    if (type === "date") return buildDate(date.year, date.month, date.day);

    const time = timePart ? parseTimePart(timePart) : null;
    if (!time) return null;
    return buildDate(date.year, date.month, date.day, time.hours, time.minutes);
};

const formatDatePart = (date: Date) =>
    `${padNumber(date.getFullYear(), 4)}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;

const formatTimePart = (date: Date) =>
    `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;

export const formatDateTimeValue = (
    date: Date | null | undefined,
    type: DateTimeType,
) => {
    if (!date || Number.isNaN(date.getTime())) return "";
    if (type === "date") return formatDatePart(date);
    if (type === "time") return formatTimePart(date);
    return `${formatDatePart(date)}T${formatTimePart(date)}`;
};

export const resolvePickerAccentVariables = (
    theme: Theme,
    color: Color | ColorLike,
): CSSObject => {
    const colorTokens = resolveColorTokens(color, theme);

    return {
        "--picker-accent": colorTokens.base,
        "--picker-accent-contrast": colorTokens.contrast,
        "--picker-accent-hover": colorTokens.alpha(14),
    };
};

export const pickerCellStyles: CSSObject = {
    borderRadius: 8,
    cursor: "pointer",
    outline: "none",
    transition: "background-color 0.15s ease",
    "&:hover": {
        backgroundColor: "var(--picker-accent-hover)",
    },
    '&[aria-selected="true"]': {
        backgroundColor: "var(--picker-accent)",
        color: "var(--picker-accent-contrast)",
        fontWeight: 600,
    },
    '&[aria-disabled="true"]': {
        opacity: 0.35,
        cursor: "not-allowed",
        backgroundColor: "transparent",
    },
    "&:focus-visible": {
        boxShadow: "0 0 0 2px var(--picker-accent)",
    },
};
