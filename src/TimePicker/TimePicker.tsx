import type { Color, ColorLike } from "@mutualzz/ui-core";
import { styled, typographyColorVar, useForkRef } from "@mutualzz/ui-core";
import {
    forwardRef,
    type KeyboardEvent,
    useLayoutEffect,
    useMemo,
    useRef,
} from "react";
import {
    getLocaleHourCycle,
    pickerCellStyles,
    resolvePickerAccentVariables,
} from "../Calendar/Calendar.helpers";
import { useUiLabels, useUiLocale } from "../UiLabels/UiLabels";
import {
    getDayPeriodLabels,
    isTimeRangeDisabled,
    padTimeNumber,
    withTime,
} from "./TimePicker.helpers";
import type { TimePickerProps } from "./TimePicker.types";

const pickerHeight = 264;
const optionHeight = 32;

const twelveHourOptions = Array.from({ length: 12 }, (_value, index) =>
    index === 0 ? 12 : index,
);
const twentyFourHourOptions = Array.from(
    { length: 24 },
    (_value, index) => index,
);
const minuteOptions = Array.from({ length: 60 }, (_value, index) => index);

const TimePickerRoot = styled("div")<{ pickerColor: Color | ColorLike }>(
    ({ theme, pickerColor }) => ({
        ...resolvePickerAccentVariables(theme, pickerColor),
        display: "flex",
        gap: theme.spacing(1),
        height: pickerHeight,
        color: typographyColorVar("primary"),
        userSelect: "none",
    }),
);

const TimeColumn = styled("div")(({ theme }) => ({
    position: "relative",
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(0.5),
    width: 44,
    height: "100%",
    overflowY: "auto",
    scrollbarWidth: "none",
    outline: "none",
}));

const TimeOption = styled("div")({
    flexShrink: 0,
    height: optionHeight,
    lineHeight: `${optionHeight}px`,
    fontSize: 13,
    textAlign: "center",
    fontVariantNumeric: "tabular-nums",
    ...pickerCellStyles,
});

const handleColumnKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>('[role="option"]'),
    );
    const currentIndex = options.indexOf(event.target as HTMLElement);
    if (currentIndex === -1) return;

    const enabledIndexes = options
        .map((option, index) =>
            option.getAttribute("aria-disabled") === "true" ? -1 : index,
        )
        .filter((index) => index !== -1);

    let nextIndex: number | undefined;
    switch (event.key) {
        case "ArrowDown":
            nextIndex = enabledIndexes.find((index) => index > currentIndex);
            break;
        case "ArrowUp":
            nextIndex = enabledIndexes.findLast(
                (index) => index < currentIndex,
            );
            break;
        case "Home":
            nextIndex = enabledIndexes[0];
            break;
        case "End":
            nextIndex = enabledIndexes[enabledIndexes.length - 1];
            break;
        case "Enter":
        case " ":
            event.preventDefault();
            options[currentIndex].click();
            return;
        default:
            return;
    }

    event.preventDefault();
    if (nextIndex === undefined) return;
    const nextOption = options[nextIndex];
    nextOption.focus();
    nextOption.scrollIntoView?.({ block: "nearest" });
    nextOption.click();
};

const TimePicker = forwardRef<HTMLDivElement, TimePickerProps>(
    (
        {
            value,
            onChange,
            min,
            max,
            locale: localeProp,
            hourCycle,
            color = "primary",
            autoFocus = false,
            ...props
        },
        ref,
    ) => {
        const labels = useUiLabels();
        const uiLocale = useUiLocale();
        const locale = localeProp ?? uiLocale;
        const rootRef = useRef<HTMLDivElement>(null);
        const handleRef = useForkRef(rootRef, ref);

        const resolvedHourCycle = useMemo(
            () => hourCycle ?? getLocaleHourCycle(locale),
            [hourCycle, locale],
        );
        const dayPeriodLabels = useMemo(
            () => getDayPeriodLabels(locale),
            [locale],
        );

        const isTwelveHour = resolvedHourCycle === "h12";
        const hourOptions = isTwelveHour
            ? twelveHourOptions
            : twentyFourHourOptions;

        const baseDate = value ?? new Date();
        const selectedHours = value?.getHours();
        const selectedMinutes = value?.getMinutes();
        const isPm = (selectedHours ?? 0) >= 12;

        const toHours24 = (hourOption: number) =>
            isTwelveHour ? (hourOption % 12) + (isPm ? 12 : 0) : hourOption;

        useLayoutEffect(() => {
            rootRef.current
                ?.querySelectorAll<HTMLElement>('[role="listbox"]')
                .forEach((column) => {
                    const selectedOption = column.querySelector<HTMLElement>(
                        '[aria-selected="true"]',
                    );
                    if (!selectedOption) return;
                    column.scrollTop =
                        selectedOption.offsetTop -
                        (column.clientHeight - selectedOption.offsetHeight) / 2;
                });
        }, []);

        const selectTime = (hours: number, minutes: number) =>
            onChange?.(withTime(baseDate, hours, minutes));

        return (
            <TimePickerRoot ref={handleRef} pickerColor={color} {...props}>
                <TimeColumn
                    role="listbox"
                    aria-label={labels.hours}
                    onKeyDown={handleColumnKeyDown}
                >
                    {hourOptions.map((hourOption, index) => {
                        const hours = toHours24(hourOption);
                        const isSelected = hours === selectedHours;
                        const isTabbable =
                            isSelected ||
                            (selectedHours === undefined && index === 0);
                        const isDisabled = isTimeRangeDisabled(
                            withTime(baseDate, hours, 0),
                            withTime(baseDate, hours, 59),
                            min,
                            max,
                        );
                        return (
                            <TimeOption
                                key={hourOption}
                                role="option"
                                tabIndex={isTabbable ? 0 : -1}
                                data-autofocus={
                                    autoFocus && isTabbable ? true : undefined
                                }
                                aria-selected={isSelected}
                                aria-disabled={isDisabled || undefined}
                                onClick={() => {
                                    if (isDisabled) return;
                                    selectTime(hours, selectedMinutes ?? 0);
                                }}
                            >
                                {padTimeNumber(hourOption)}
                            </TimeOption>
                        );
                    })}
                </TimeColumn>

                <TimeColumn
                    role="listbox"
                    aria-label={labels.minutes}
                    onKeyDown={handleColumnKeyDown}
                >
                    {minuteOptions.map((minutes) => {
                        const hours = selectedHours ?? 0;
                        const isSelected = minutes === selectedMinutes;
                        const isTabbable =
                            isSelected ||
                            (selectedMinutes === undefined && minutes === 0);
                        const optionDate = withTime(baseDate, hours, minutes);
                        const isDisabled = isTimeRangeDisabled(
                            optionDate,
                            optionDate,
                            min,
                            max,
                        );
                        return (
                            <TimeOption
                                key={minutes}
                                role="option"
                                tabIndex={isTabbable ? 0 : -1}
                                aria-selected={isSelected}
                                aria-disabled={isDisabled || undefined}
                                onClick={() => {
                                    if (isDisabled) return;
                                    selectTime(hours, minutes);
                                }}
                            >
                                {padTimeNumber(minutes)}
                            </TimeOption>
                        );
                    })}
                </TimeColumn>

                {isTwelveHour && (
                    <TimeColumn
                        role="listbox"
                        aria-label={labels.dayPeriod}
                        onKeyDown={handleColumnKeyDown}
                    >
                        {[false, true].map((optionIsPm) => {
                            const startHours = optionIsPm ? 12 : 0;
                            const isSelected =
                                value != null && optionIsPm === isPm;
                            const isTabbable =
                                isSelected || (value == null && !optionIsPm);
                            const isDisabled = isTimeRangeDisabled(
                                withTime(baseDate, startHours, 0),
                                withTime(baseDate, startHours + 11, 59),
                                min,
                                max,
                            );
                            return (
                                <TimeOption
                                    key={startHours}
                                    role="option"
                                    tabIndex={isTabbable ? 0 : -1}
                                    aria-selected={isSelected}
                                    aria-disabled={isDisabled || undefined}
                                    onClick={() => {
                                        if (isDisabled) return;
                                        selectTime(
                                            ((selectedHours ?? 0) % 12) +
                                                startHours,
                                            selectedMinutes ?? 0,
                                        );
                                    }}
                                >
                                    {optionIsPm
                                        ? dayPeriodLabels.pm
                                        : dayPeriodLabels.am}
                                </TimeOption>
                            );
                        })}
                    </TimeColumn>
                )}
            </TimePickerRoot>
        );
    },
);

TimePicker.displayName = "TimePicker";

export { TimePicker };
