import type { Color, ColorLike } from "@mutualzz/ui-core";
import type { HTMLAttributes } from "react";

export type DateTimeType = "date" | "datetime-local" | "time";

export type HourCycle = "h12" | "h23";

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type CalendarView = "day" | "month" | "year";

export interface CalendarProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onChange" | "color" | "defaultValue"
> {
    value?: Date | null;
    onChange?: (date: Date) => void;
    defaultMonth?: Date;
    min?: Date | null;
    max?: Date | null;
    locale?: string;
    weekStartsOn?: WeekdayIndex;
    color?: Color | ColorLike;
    autoFocus?: boolean;
}
