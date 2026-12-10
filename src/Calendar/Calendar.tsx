import type { Color, ColorLike } from "@mutualzz/ui-core";
import { styled, typographyColorVar, useForkRef } from "@mutualzz/ui-core";
import {
    forwardRef,
    type KeyboardEvent,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    PiCaretDownBold,
    PiCaretLeftBold,
    PiCaretRightBold,
} from "react-icons/pi";
import { Button } from "../Button/Button";
import { IconButton } from "../IconButton/IconButton";
import { Typography } from "../Typography/Typography";
import { useUiLabels, useUiLocale } from "../UiLabels/UiLabels";
import {
    addDays,
    addMonths,
    clampDate,
    formatDateTimeValue,
    formatMonthYear,
    getLocaleWeekStart,
    getMonthGrid,
    getMonthLabels,
    getViewRange,
    getWeekdayLabels,
    isDayDisabled,
    isInViewRange,
    isRangeDisabled,
    isSameDay,
    isSameMonth,
    pickerCellStyles,
    resolveLocale,
    resolvePickerAccentVariables,
    viewStepInMonths,
} from "./Calendar.helpers";
import type { CalendarProps, CalendarView } from "./Calendar.types";

const periodColumns = 4;
const periodRows = 3;

const CalendarRoot = styled("div")<{ calendarColor: Color | ColorLike }>(
    ({ theme, calendarColor }) => ({
        ...resolvePickerAccentVariables(theme, calendarColor),
        display: "flex",
        flexDirection: "column",
        gap: theme.spacing(2),
        width: "max-content",
        color: typographyColorVar("primary"),
        userSelect: "none",
    }),
);

const CalendarHeader = styled("div")(({ theme }) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
}));

const CalendarGrid = styled("table")(({ theme }) => ({
    borderCollapse: "separate",
    borderSpacing: theme.spacing(0.5),
}));

const WeekdayCell = styled("th")({
    width: 32,
    height: 24,
    padding: 0,
    fontSize: 12,
    fontWeight: 600,
    textAlign: "center",
    color: typographyColorVar("muted"),
});

const DayCell = styled("td")({
    width: 32,
    height: 32,
    padding: 0,
    fontSize: 13,
    textAlign: "center",
    '&[data-outside="true"]': {
        color: typographyColorVar("muted"),
    },
    '&[data-today="true"]': {
        boxShadow: "inset 0 0 0 1px var(--picker-accent)",
    },
    ...pickerCellStyles,
});

const PeriodCell = styled("td")({
    width: 56,
    height: 64,
    padding: 0,
    fontSize: 13,
    textAlign: "center",
    '&[data-today="true"]': {
        boxShadow: "inset 0 0 0 1px var(--picker-accent)",
    },
    ...pickerCellStyles,
});

const firstOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1);

const isSameYear = (first: Date, second: Date) =>
    first.getFullYear() === second.getFullYear();

const isSamePeriod = (view: CalendarView, first: Date, second: Date) => {
    if (view === "day") return isSameDay(first, second);
    if (view === "month") return isSameMonth(first, second);
    return isSameYear(first, second);
};

const chunkIntoRows = <Item,>(items: Item[], columns: number) =>
    Array.from(
        { length: Math.ceil(items.length / columns) },
        (_row, rowIndex) =>
            items.slice(rowIndex * columns, rowIndex * columns + columns),
    );

const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
    (
        {
            value,
            onChange,
            defaultMonth,
            min,
            max,
            locale: localeProp,
            weekStartsOn,
            color = "primary",
            autoFocus = false,
            onKeyDown,
            ...props
        },
        ref,
    ) => {
        const labels = useUiLabels();
        const uiLocale = useUiLocale();
        const locale = localeProp ?? uiLocale;
        const rootRef = useRef<HTMLDivElement>(null);
        const handleRootRef = useForkRef(rootRef, ref);
        const gridRef = useRef<HTMLTableElement>(null);
        const shouldFocusCellRef = useRef(false);

        const [view, setView] = useState<CalendarView>("day");
        const [focusedDate, setFocusedDate] = useState<Date | null>(null);
        const [visibleMonth, setVisibleMonth] = useState(() =>
            firstOfMonth(value ?? defaultMonth ?? new Date()),
        );

        const valueMonthKey = value
            ? value.getFullYear() * 12 + value.getMonth()
            : null;

        useEffect(() => {
            if (!value) return;
            setVisibleMonth(firstOfMonth(value));
        }, [valueMonthKey]);

        useEffect(() => {
            if (!shouldFocusCellRef.current) return;
            shouldFocusCellRef.current = false;
            gridRef.current
                ?.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
                ?.focus();
        });

        const resolvedWeekStart = useMemo(
            () => weekStartsOn ?? getLocaleWeekStart(locale),
            [weekStartsOn, locale],
        );

        const weekdayLabels = useMemo(
            () => getWeekdayLabels(locale, resolvedWeekStart),
            [locale, resolvedWeekStart],
        );

        const shortMonthLabels = useMemo(
            () => getMonthLabels(locale, "short"),
            [locale],
        );

        const fullDateFormatter = useMemo(
            () =>
                new Intl.DateTimeFormat(resolveLocale(locale), {
                    dateStyle: "full",
                }),
            [locale],
        );

        const yearFormatter = useMemo(
            () =>
                new Intl.DateTimeFormat(resolveLocale(locale), {
                    year: "numeric",
                }),
            [locale],
        );

        const weeks = useMemo(
            () =>
                getMonthGrid(
                    visibleMonth.getFullYear(),
                    visibleMonth.getMonth(),
                    resolvedWeekStart,
                ),
            [visibleMonth, resolvedWeekStart],
        );

        const today = new Date();
        const viewRange = getViewRange(view, visibleMonth);
        const viewStep = viewStepInMonths[view];

        const viewTitle =
            view === "day"
                ? formatMonthYear(visibleMonth, locale)
                : view === "month"
                  ? yearFormatter.format(visibleMonth)
                  : `${viewRange.start.getFullYear()} – ${viewRange.end.getFullYear()}`;

        const previousAnchor = addMonths(visibleMonth, -viewStep);
        const nextAnchor = addMonths(visibleMonth, viewStep);
        const canGoPrevious = !isDayDisabled(
            getViewRange(view, previousAnchor).end,
            min,
            null,
        );
        const canGoNext = !isDayDisabled(
            getViewRange(view, nextAnchor).start,
            null,
            max,
        );

        const navigationLabels = {
            day: { previous: labels.previousMonth, next: labels.nextMonth },
            month: { previous: labels.previousYear, next: labels.nextYear },
            year: { previous: labels.previousYears, next: labels.nextYears },
        }[view];

        const tabbableDate =
            [focusedDate, value, today].find(
                (candidate): candidate is Date =>
                    candidate != null &&
                    isInViewRange(candidate, view, visibleMonth),
            ) ?? viewRange.start;

        const focusIsInside = () =>
            rootRef.current?.contains(document.activeElement) ?? false;

        const moveFocusTo = (nextDate: Date) => {
            shouldFocusCellRef.current = true;
            setFocusedDate(nextDate);
            if (!isInViewRange(nextDate, view, visibleMonth)) {
                setVisibleMonth(firstOfMonth(nextDate));
            }
        };

        const showView = (nextView: CalendarView) => {
            shouldFocusCellRef.current = focusIsInside();
            setFocusedDate(null);
            setView(nextView);
        };

        const selectDay = (day: Date) => {
            setFocusedDate(day);
            if (isDayDisabled(day, min, max)) return;
            const selectedDate = new Date(
                day.getFullYear(),
                day.getMonth(),
                day.getDate(),
                value?.getHours() ?? 0,
                value?.getMinutes() ?? 0,
            );
            onChange?.(clampDate(selectedDate, min, max));
        };

        const isPeriodDisabled = (periodView: CalendarView, date: Date) => {
            const { start, end } = getViewRange(
                periodView === "month" ? "day" : "month",
                date,
            );
            return isRangeDisabled(start, end, min, max);
        };

        const selectPeriod = (date: Date) => {
            if (isPeriodDisabled(view, date)) return;
            if (view === "month") {
                setVisibleMonth(firstOfMonth(date));
                showView("day");
                return;
            }
            setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
            showView("month");
        };

        const selectFocused = () => {
            if (view === "day") selectDay(tabbableDate);
            else selectPeriod(tabbableDate);
        };

        const getNextDayFocus = (
            key: string,
            horizontalStep: number,
            shiftKey: boolean,
        ) => {
            const daysFromWeekStart =
                (tabbableDate.getDay() - resolvedWeekStart + 7) % 7;
            switch (key) {
                case "ArrowLeft":
                    return addDays(tabbableDate, -horizontalStep);
                case "ArrowRight":
                    return addDays(tabbableDate, horizontalStep);
                case "ArrowUp":
                    return addDays(tabbableDate, -7);
                case "ArrowDown":
                    return addDays(tabbableDate, 7);
                case "Home":
                    return addDays(tabbableDate, -daysFromWeekStart);
                case "End":
                    return addDays(tabbableDate, 6 - daysFromWeekStart);
                case "PageUp":
                    return addMonths(tabbableDate, shiftKey ? -12 : -1);
                case "PageDown":
                    return addMonths(tabbableDate, shiftKey ? 12 : 1);
                default:
                    return null;
            }
        };

        const getNextPeriodFocus = (key: string, horizontalStep: number) => {
            const monthsPerCell = view === "month" ? 1 : 12;
            const indexInPage =
                view === "month"
                    ? tabbableDate.getMonth()
                    : tabbableDate.getFullYear() -
                      viewRange.start.getFullYear();
            const lastIndex = periodColumns * periodRows - 1;
            const moveByCells = (cells: number) =>
                addMonths(tabbableDate, cells * monthsPerCell);
            switch (key) {
                case "ArrowLeft":
                    return moveByCells(-horizontalStep);
                case "ArrowRight":
                    return moveByCells(horizontalStep);
                case "ArrowUp":
                    return moveByCells(-periodColumns);
                case "ArrowDown":
                    return moveByCells(periodColumns);
                case "Home":
                    return moveByCells(-indexInPage);
                case "End":
                    return moveByCells(lastIndex - indexInPage);
                case "PageUp":
                    return addMonths(tabbableDate, -viewStep);
                case "PageDown":
                    return addMonths(tabbableDate, viewStep);
                default:
                    return null;
            }
        };

        const handleGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectFocused();
                return;
            }
            const isRightToLeft =
                getComputedStyle(event.currentTarget).direction === "rtl";
            const horizontalStep = isRightToLeft ? -1 : 1;
            const nextDate =
                view === "day"
                    ? getNextDayFocus(event.key, horizontalStep, event.shiftKey)
                    : getNextPeriodFocus(event.key, horizontalStep);
            if (!nextDate) return;
            event.preventDefault();
            moveFocusTo(nextDate);
        };

        const handleRootKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === "Escape" && view !== "day") {
                event.preventDefault();
                event.stopPropagation();
                showView(view === "year" ? "month" : "day");
                return;
            }
            onKeyDown?.(event);
        };

        const renderDayGrid = () => (
            <>
                <thead>
                    <tr>
                        {weekdayLabels.map((weekdayLabel) => (
                            <WeekdayCell
                                key={weekdayLabel.long}
                                scope="col"
                                abbr={weekdayLabel.long}
                            >
                                {weekdayLabel.narrow}
                            </WeekdayCell>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {weeks.map((week) => (
                        <tr key={formatDateTimeValue(week[0], "date")}>
                            {week.map((day) => {
                                const isTabbable = isSameDay(day, tabbableDate);
                                return (
                                    <DayCell
                                        key={formatDateTimeValue(day, "date")}
                                        role="gridcell"
                                        tabIndex={isTabbable ? 0 : -1}
                                        data-autofocus={
                                            autoFocus && isTabbable
                                                ? true
                                                : undefined
                                        }
                                        aria-label={fullDateFormatter.format(
                                            day,
                                        )}
                                        aria-selected={
                                            value
                                                ? isSameDay(day, value)
                                                : false
                                        }
                                        aria-disabled={
                                            isDayDisabled(day, min, max) ||
                                            undefined
                                        }
                                        data-outside={
                                            !isSameMonth(day, visibleMonth)
                                        }
                                        data-today={isSameDay(day, today)}
                                        onClick={() => selectDay(day)}
                                    >
                                        {day.getDate()}
                                    </DayCell>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </>
        );

        const renderPeriodGrid = () => {
            const firstYear = viewRange.start.getFullYear();
            const periods = Array.from(
                { length: periodColumns * periodRows },
                (_period, index) =>
                    view === "month"
                        ? new Date(firstYear, index, 1)
                        : new Date(
                              firstYear + index,
                              tabbableDate.getMonth(),
                              1,
                          ),
            );
            return (
                <tbody>
                    {chunkIntoRows(periods, periodColumns).map((row) => (
                        <tr key={formatDateTimeValue(row[0], "date")}>
                            {row.map((period) => {
                                const isTabbable = isSamePeriod(
                                    view,
                                    period,
                                    tabbableDate,
                                );
                                const visibleLabel =
                                    view === "month"
                                        ? shortMonthLabels[period.getMonth()]
                                        : String(period.getFullYear());
                                return (
                                    <PeriodCell
                                        key={formatDateTimeValue(
                                            period,
                                            "date",
                                        )}
                                        role="gridcell"
                                        tabIndex={isTabbable ? 0 : -1}
                                        aria-label={
                                            view === "month"
                                                ? formatMonthYear(
                                                      period,
                                                      locale,
                                                  )
                                                : String(period.getFullYear())
                                        }
                                        aria-selected={
                                            value
                                                ? isSamePeriod(
                                                      view,
                                                      period,
                                                      value,
                                                  )
                                                : false
                                        }
                                        aria-disabled={
                                            isPeriodDisabled(view, period) ||
                                            undefined
                                        }
                                        data-today={isSamePeriod(
                                            view,
                                            period,
                                            today,
                                        )}
                                        onClick={() => {
                                            setFocusedDate(period);
                                            selectPeriod(period);
                                        }}
                                    >
                                        {visibleLabel}
                                    </PeriodCell>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            );
        };

        return (
            <CalendarRoot
                ref={handleRootRef}
                calendarColor={color}
                onKeyDown={handleRootKeyDown}
                {...props}
            >
                <CalendarHeader>
                    <IconButton
                        size="sm"
                        variant="plain"
                        color="neutral"
                        aria-label={navigationLabels.previous}
                        disabled={!canGoPrevious}
                        onClick={() => setVisibleMonth(previousAnchor)}
                    >
                        <PiCaretLeftBold />
                    </IconButton>
                    <span aria-live="polite">
                        {view === "year" ? (
                            <Typography level="body-sm" weight={600}>
                                {viewTitle}
                            </Typography>
                        ) : (
                            <Button
                                size="sm"
                                variant="plain"
                                color="neutral"
                                endDecorator={<PiCaretDownBold />}
                                onClick={() =>
                                    showView(view === "day" ? "month" : "year")
                                }
                            >
                                {viewTitle}
                            </Button>
                        )}
                    </span>
                    <IconButton
                        size="sm"
                        variant="plain"
                        color="neutral"
                        aria-label={navigationLabels.next}
                        disabled={!canGoNext}
                        onClick={() => setVisibleMonth(nextAnchor)}
                    >
                        <PiCaretRightBold />
                    </IconButton>
                </CalendarHeader>

                <CalendarGrid
                    ref={gridRef}
                    role="grid"
                    aria-label={viewTitle}
                    onKeyDown={handleGridKeyDown}
                >
                    {view === "day" ? renderDayGrid() : renderPeriodGrid()}
                </CalendarGrid>
            </CalendarRoot>
        );
    },
);

Calendar.displayName = "Calendar";

export { Calendar };
