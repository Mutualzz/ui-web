import type { Color, ColorLike } from "@mutualzz/ui-core";
import type { HTMLAttributes } from "react";
import type { HourCycle } from "../Calendar/Calendar.types";

export interface TimePickerProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onChange" | "color" | "defaultValue"
> {
    value?: Date | null;
    onChange?: (date: Date) => void;
    min?: Date | null;
    max?: Date | null;
    locale?: string;
    hourCycle?: HourCycle;
    color?: Color | ColorLike;
    autoFocus?: boolean;
}
