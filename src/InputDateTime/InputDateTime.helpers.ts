import {
    parseDateTimeValue,
    resolveLocale,
} from "../Calendar/Calendar.helpers";
import type { DateTimeType, HourCycle } from "../Calendar/Calendar.types";

type DisplayField = "year" | "month" | "day" | "hour" | "minute";

const displayFields = new Set<string>([
    "year",
    "month",
    "day",
    "hour",
    "minute",
]);

const afternoonSample = new Date(2026, 10, 27, 15, 30);

export const createDisplayFormatter = (
    locale: string | undefined,
    type: DateTimeType,
    hourCycle: HourCycle,
) =>
    new Intl.DateTimeFormat(resolveLocale(locale), {
        numberingSystem: "latn",
        ...(type !== "time" && {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }),
        ...(type !== "date" && {
            hour: "2-digit",
            minute: "2-digit",
            hourCycle,
        }),
    });

const padPart = (value: string | number | undefined, length = 2) =>
    String(value ?? "").padStart(length, "0");

export const parseDisplayValue = (
    text: string,
    formatter: Intl.DateTimeFormat,
    type: DateTimeType,
    hourCycle: HourCycle,
) => {
    const sampleParts = formatter.formatToParts(afternoonSample);
    const fieldOrder = sampleParts
        .map((part) => part.type)
        .filter((partType): partType is DisplayField =>
            displayFields.has(partType),
        );

    const numbers = text.match(/\d+/g) ?? [];
    if (numbers.length !== fieldOrder.length) return null;

    const fieldValues: Partial<Record<DisplayField, string>> = {};
    fieldOrder.forEach((field, index) => {
        fieldValues[field] = numbers[index];
    });

    if (type !== "time" && fieldValues.year?.length !== 4) return null;

    let hours = Number(fieldValues.hour ?? 0);
    if (hourCycle === "h12" && hours <= 12) {
        const pmLabel =
            sampleParts.find((part) => part.type === "dayPeriod")?.value ?? "";
        const hasPmLabel =
            pmLabel !== "" &&
            text.toLocaleLowerCase().includes(pmLabel.toLocaleLowerCase());
        const isPm = hasPmLabel || /p\.?\s?m/i.test(text);
        hours = (hours % 12) + (isPm ? 12 : 0);
    }

    const datePart = `${fieldValues.year}-${padPart(fieldValues.month)}-${padPart(fieldValues.day)}`;
    const timePart = `${padPart(hours)}:${padPart(fieldValues.minute)}`;

    if (type === "date") return parseDateTimeValue(datePart, type);
    if (type === "time") return parseDateTimeValue(timePart, type);
    return parseDateTimeValue(`${datePart}T${timePart}`, type);
};
