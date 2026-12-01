import type {
    DateTimeType,
    HourCycle,
    WeekdayIndex,
} from "../Calendar/Calendar.types";
import type { InputRootProps } from "../InputRoot/InputRoot.types";

export interface InputDateTimeProps extends Omit<
    InputRootProps,
    "type" | "value" | "defaultValue" | "onChange" | "min" | "max"
> {
    type?: DateTimeType;
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    min?: string;
    max?: string;
    locale?: string;
    weekStartsOn?: WeekdayIndex;
    hourCycle?: HourCycle;
}
