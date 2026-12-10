import {
    type ChangeEvent,
    type FocusEvent,
    forwardRef,
    type KeyboardEvent,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { PiCalendarBlankBold, PiClockBold } from "react-icons/pi";
import { Button } from "../Button/Button";
import { Calendar } from "../Calendar/Calendar";
import {
    clampDate,
    formatDateTimeValue,
    getLocaleHourCycle,
    parseDateTimeValue,
} from "../Calendar/Calendar.helpers";
import { Divider } from "../Divider/Divider";
import { IconButton } from "../IconButton/IconButton";
import { InputBase } from "../InputBase/InputBase";
import { InputDecoratorWrapper } from "../InputDecoratorWrapper/InputDecoratorWrapper";
import { InputRoot } from "../InputRoot/InputRoot";
import { Popover } from "../Popover/Popover";
import { Stack } from "../Stack/Stack";
import { TimePicker } from "../TimePicker/TimePicker";
import { useUiLabels, useUiLocale } from "../UiLabels/UiLabels";
import { useTheme } from "../useTheme";
import {
    createDisplayFormatter,
    parseDisplayValue,
} from "./InputDateTime.helpers";
import type { InputDateTimeProps } from "./InputDateTime.types";

const InputDateTime = forwardRef<HTMLInputElement, InputDateTimeProps>(
    (
        {
            type = "date",
            value: valueProp,
            defaultValue,
            onChange,
            min,
            max,
            locale: localeProp,
            weekStartsOn,
            hourCycle,
            color = "neutral",
            textColor = "inherit",
            variant = "outlined",
            size = "md",
            startDecorator,
            endDecorator,
            fullWidth = false,
            error = false,
            disabled = false,
            className,
            style,
            onBlur,
            onKeyDown,
            ...props
        },
        ref,
    ) => {
        const labels = useUiLabels();
        const uiLocale = useUiLocale();
        const { theme } = useTheme();
        const locale = localeProp ?? uiLocale;

        const isControlled = valueProp !== undefined;
        const [internalValue, setInternalValue] = useState(defaultValue ?? "");
        const currentValue = isControlled ? valueProp : internalValue;

        const [isPickerOpen, setIsPickerOpen] = useState(false);
        const pickerButtonRef = useRef<HTMLButtonElement>(null);

        const resolvedHourCycle = useMemo(
            () => hourCycle ?? getLocaleHourCycle(locale),
            [hourCycle, locale],
        );

        const displayFormatter = useMemo(
            () => createDisplayFormatter(locale, type, resolvedHourCycle),
            [locale, type, resolvedHourCycle],
        );

        const currentDate = parseDateTimeValue(currentValue, type);
        const minDate = parseDateTimeValue(min, type);
        const maxDate = parseDateTimeValue(max, type);

        const formatForDisplay = (date: Date | null) =>
            date ? displayFormatter.format(date) : "";

        const [inputText, setInputText] = useState(() =>
            formatForDisplay(currentDate),
        );

        useEffect(() => {
            setInputText(
                formatForDisplay(parseDateTimeValue(currentValue, type)),
            );
        }, [currentValue, type, displayFormatter]);

        const commitDate = (date: Date | null) => {
            const nextDate = date ? clampDate(date, minDate, maxDate) : null;
            const nextValue = formatDateTimeValue(nextDate, type);
            setInputText(formatForDisplay(nextDate));
            if (nextValue === currentValue) return;
            if (!isControlled) setInternalValue(nextValue);
            onChange?.(nextValue);
        };

        const commitTypedText = () => {
            if (inputText.trim() === "") {
                commitDate(null);
                return;
            }
            const typedDate = parseDisplayValue(
                inputText,
                displayFormatter,
                type,
                resolvedHourCycle,
            );
            if (!typedDate) {
                setInputText(formatForDisplay(currentDate));
                return;
            }
            commitDate(typedDate);
        };

        const handleTextChange = (event: ChangeEvent<HTMLInputElement>) =>
            setInputText(event.target.value);

        const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
            commitTypedText();
            onBlur?.(event);
        };

        const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === "Enter") commitTypedText();
            if (event.key === "ArrowDown" && event.altKey && !endDecorator) {
                event.preventDefault();
                commitTypedText();
                handlePickerOpenChange(true);
            }
            onKeyDown?.(event);
        };

        const closePicker = () => {
            setIsPickerOpen(false);
            pickerButtonRef.current?.focus();
        };

        const handleCalendarChange = (date: Date) => {
            commitDate(date);
            if (type === "date") closePicker();
        };

        const handleTimeChange = (date: Date) => commitDate(date);

        const handlePickerOpenChange = (open: boolean) => {
            if (disabled) return;
            setIsPickerOpen(open);
        };

        const showCalendar = type !== "time";
        const showTime = type !== "date";

        return (
            <InputRoot
                className={className}
                style={style}
                color={color}
                textColor={textColor}
                variant={variant}
                size={size}
                fullWidth={fullWidth}
                error={error}
                disabled={disabled}
            >
                {startDecorator && (
                    <InputDecoratorWrapper position="start">
                        {startDecorator}
                    </InputDecoratorWrapper>
                )}

                <InputBase
                    {...props}
                    ref={ref}
                    type="text"
                    value={inputText}
                    onChange={handleTextChange}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    size={size}
                    fullWidth={fullWidth}
                    disabled={disabled}
                    aria-invalid={error || undefined}
                />

                {endDecorator ? (
                    <InputDecoratorWrapper position="end">
                        {endDecorator}
                    </InputDecoratorWrapper>
                ) : (
                    <InputDecoratorWrapper position="end">
                        <Popover
                            isOpen={isPickerOpen}
                            onOpenChange={handlePickerOpenChange}
                            placement="bottom"
                            align="end"
                            color="neutral"
                            elevation={5}
                            css={{ padding: theme.spacing(2) }}
                            trigger={
                                <IconButton
                                    ref={pickerButtonRef}
                                    size="sm"
                                    variant="plain"
                                    color="neutral"
                                    disabled={disabled}
                                    aria-label={
                                        showCalendar
                                            ? labels.chooseDate
                                            : labels.chooseTime
                                    }
                                >
                                    {showCalendar ? (
                                        <PiCalendarBlankBold />
                                    ) : (
                                        <PiClockBold />
                                    )}
                                </IconButton>
                            }
                        >
                            <Stack direction="column" spacing={1}>
                                <Stack direction="row" spacing={1}>
                                    {showCalendar && (
                                        <Calendar
                                            value={currentDate}
                                            onChange={handleCalendarChange}
                                            min={minDate}
                                            max={maxDate}
                                            locale={locale}
                                            weekStartsOn={weekStartsOn}
                                            autoFocus
                                        />
                                    )}
                                    {showCalendar && showTime && (
                                        <Divider orientation="vertical" />
                                    )}
                                    {showTime && (
                                        <TimePicker
                                            value={currentDate}
                                            onChange={handleTimeChange}
                                            min={minDate}
                                            max={maxDate}
                                            locale={locale}
                                            hourCycle={resolvedHourCycle}
                                            autoFocus={!showCalendar}
                                        />
                                    )}
                                </Stack>
                                {showTime && (
                                    <Stack
                                        direction="row"
                                        justifyContent="flex-end"
                                    >
                                        <Button size="sm" onClick={closePicker}>
                                            {labels.done}
                                        </Button>
                                    </Stack>
                                )}
                            </Stack>
                        </Popover>
                    </InputDecoratorWrapper>
                )}
            </InputRoot>
        );
    },
);

InputDateTime.displayName = "InputDateTime";

export { InputDateTime };
