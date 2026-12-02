import { renderWithTheme } from "@test-utils";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Calendar } from "./Calendar";
import {
    formatMonthYear,
    getMonthLabels,
    getViewRange,
    getYearPageStart,
    isInViewRange,
    isRangeDisabled,
} from "./Calendar.helpers";
import type { CalendarProps } from "./Calendar.types";

const getCell = (name: string | RegExp) =>
    screen.getByRole("gridcell", { name });

const getGrid = (name: string) => screen.getByRole("grid", { name });

const renderNovember = (props: Partial<CalendarProps> = {}) =>
    renderWithTheme(
        <Calendar value={new Date(2026, 10, 15)} locale="en-US" {...props} />,
    );

const openMonthView = async (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole("button", { name: "November 2026" }));

const openYearView = async (user: ReturnType<typeof userEvent.setup>) => {
    await openMonthView(user);
    await user.click(screen.getByRole("button", { name: "2026" }));
};

const FIXED_TODAY = new Date(2030, 5, 15);

beforeEach(() => {
    jest.useFakeTimers({
        now: FIXED_TODAY,
        doNotFake: [
            "hrtime",
            "nextTick",
            "performance",
            "queueMicrotask",
            "requestAnimationFrame",
            "cancelAnimationFrame",
            "requestIdleCallback",
            "cancelIdleCallback",
            "setImmediate",
            "clearImmediate",
            "setInterval",
            "clearInterval",
            "setTimeout",
            "clearTimeout",
        ],
    });
});

afterEach(() => {
    jest.useRealTimers();
});

describe("view helpers", () => {
    it.each([
        [2026, 2016],
        [2027, 2016],
        [2028, 2028],
        [1995, 1992],
    ])("puts %i on the page starting at %i", (year, pageStart) => {
        expect(getYearPageStart(year)).toBe(pageStart);
    });

    it("returns the range each view covers", () => {
        const anchor = new Date(2026, 10, 15);
        expect(getViewRange("day", anchor)).toEqual({
            start: new Date(2026, 10, 1),
            end: new Date(2026, 10, 30),
        });
        expect(getViewRange("month", anchor)).toEqual({
            start: new Date(2026, 0, 1),
            end: new Date(2026, 11, 31),
        });
        expect(getViewRange("year", anchor)).toEqual({
            start: new Date(2016, 0, 1),
            end: new Date(2027, 11, 31),
        });
    });

    it("checks whether a date is on the current page", () => {
        const anchor = new Date(2026, 10, 1);
        expect(isInViewRange(new Date(2026, 10, 30, 23), "day", anchor)).toBe(
            true,
        );
        expect(isInViewRange(new Date(2026, 11, 1), "day", anchor)).toBe(false);
        expect(isInViewRange(new Date(2027, 5, 1), "year", anchor)).toBe(true);
        expect(isInViewRange(new Date(2028, 0, 1), "year", anchor)).toBe(false);
    });

    it("disables a range only when it is entirely outside min/max", () => {
        const min = new Date(2026, 10, 10);
        const max = new Date(2027, 1, 1);
        expect(
            isRangeDisabled(
                new Date(2026, 9, 1),
                new Date(2026, 9, 31),
                min,
                max,
            ),
        ).toBe(true);
        expect(
            isRangeDisabled(
                new Date(2026, 10, 1),
                new Date(2026, 10, 30),
                min,
                max,
            ),
        ).toBe(false);
        expect(
            isRangeDisabled(
                new Date(2027, 1, 1),
                new Date(2027, 1, 28),
                min,
                max,
            ),
        ).toBe(false);
        expect(
            isRangeDisabled(
                new Date(2027, 2, 1),
                new Date(2027, 2, 31),
                min,
                max,
            ),
        ).toBe(true);
    });

    it("can name months in short form", () => {
        expect(getMonthLabels("en-US", "short")[0]).toBe("Jan");
        expect(getMonthLabels("en-US", "short")[11]).toBe("Dec");
    });
});

describe("Calendar month view", () => {
    it("opens from the title and lists the twelve months", async () => {
        const user = userEvent.setup();
        renderNovember();
        await openMonthView(user);
        expect(getGrid("2026")).toBeInTheDocument();
        const months = screen.getAllByRole("gridcell");
        expect(months).toHaveLength(12);
        expect(months[0]).toHaveTextContent("Jan");
        expect(months[11]).toHaveTextContent("Dec");
        expect(getCell("November 2026")).toHaveAttribute(
            "aria-selected",
            "true",
        );
    });

    it("returns to the day view on the picked month without changing the value", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderNovember({ onChange: handleChange });
        await openMonthView(user);
        await user.click(getCell("March 2026"));
        expect(getGrid("March 2026")).toBeInTheDocument();
        expect(handleChange).not.toHaveBeenCalled();
    });

    it("moves a year at a time with the arrows", async () => {
        const user = userEvent.setup();
        renderNovember();
        await openMonthView(user);
        await user.click(screen.getByRole("button", { name: "Next year" }));
        expect(getGrid("2027")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Previous year" }));
        await user.click(screen.getByRole("button", { name: "Previous year" }));
        expect(getGrid("2025")).toBeInTheDocument();
    });

    it("marks the current month", async () => {
        const user = userEvent.setup();
        const today = new Date();
        renderWithTheme(<Calendar value={today} locale="en-US" />);
        await user.click(
            screen.getByRole("button", {
                name: formatMonthYear(today, "en-US"),
            }),
        );
        expect(getCell(formatMonthYear(today, "en-US"))).toHaveAttribute(
            "data-today",
            "true",
        );
    });

    it("disables months outside min/max and ignores clicks on them", async () => {
        const user = userEvent.setup();
        renderNovember({
            min: new Date(2026, 10, 10),
            max: new Date(2027, 1, 1),
        });
        await openMonthView(user);
        expect(getCell("October 2026")).toHaveAttribute(
            "aria-disabled",
            "true",
        );
        expect(getCell("November 2026")).not.toHaveAttribute("aria-disabled");
        expect(
            screen.getByRole("button", { name: "Previous year" }),
        ).toBeDisabled();
        expect(screen.getByRole("button", { name: "Next year" })).toBeEnabled();
        await user.click(getCell("October 2026"));
        expect(getGrid("2026")).toBeInTheDocument();
    });
});

describe("Calendar year view", () => {
    it("opens from the month view title and shows twelve years", async () => {
        const user = userEvent.setup();
        renderNovember();
        await openYearView(user);
        expect(getGrid("2016 – 2027")).toBeInTheDocument();
        const years = screen.getAllByRole("gridcell");
        expect(years).toHaveLength(12);
        expect(years[0]).toHaveTextContent("2016");
        expect(years[11]).toHaveTextContent("2027");
        expect(getCell("2026")).toHaveAttribute("aria-selected", "true");
    });

    it("pages twelve years at a time", async () => {
        const user = userEvent.setup();
        renderNovember();
        await openYearView(user);
        await user.click(
            screen.getByRole("button", { name: "Previous years" }),
        );
        expect(getGrid("2004 – 2015")).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Next years" }));
        await user.click(screen.getByRole("button", { name: "Next years" }));
        expect(getGrid("2028 – 2039")).toBeInTheDocument();
    });

    it("disables years outside min/max", async () => {
        const user = userEvent.setup();
        renderNovember({
            min: new Date(2026, 10, 10),
            max: new Date(2027, 1, 1),
        });
        await openYearView(user);
        expect(getCell("2025")).toHaveAttribute("aria-disabled", "true");
        expect(getCell("2026")).not.toHaveAttribute("aria-disabled");
        expect(getCell("2027")).not.toHaveAttribute("aria-disabled");
        expect(
            screen.getByRole("button", { name: "Previous years" }),
        ).toBeDisabled();
        expect(
            screen.getByRole("button", { name: "Next years" }),
        ).toBeDisabled();
    });

    it("gets to a birthday in a few clicks", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderNovember({ onChange: handleChange, max: new Date(2026, 10, 27) });
        await openYearView(user);
        await user.click(
            screen.getByRole("button", { name: "Previous years" }),
        );
        await user.click(
            screen.getByRole("button", { name: "Previous years" }),
        );
        await user.click(getCell("1995"));
        expect(getGrid("1995")).toBeInTheDocument();
        await user.click(getCell("June 1995"));
        expect(getGrid("June 1995")).toBeInTheDocument();
        await user.click(getCell(/June 15, 1995/));
        expect(handleChange).toHaveBeenCalledWith(new Date(1995, 5, 15));
    });
});

describe("Calendar views with the keyboard", () => {
    it("moves focus into the month grid when the title is activated", async () => {
        const user = userEvent.setup();
        renderNovember();
        screen.getByRole("button", { name: "November 2026" }).focus();
        await user.keyboard("{Enter}");
        expect(getCell("November 2026")).toHaveFocus();
    });

    it.each([
        ["{ArrowRight}", "December 2026", "2026"],
        ["{ArrowLeft}", "October 2026", "2026"],
        ["{ArrowDown}{ArrowDown}", "July 2027", "2027"],
        ["{ArrowUp}", "July 2026", "2026"],
        ["{Home}", "January 2026", "2026"],
        ["{End}", "December 2026", "2026"],
        ["{PageUp}", "November 2025", "2025"],
        ["{PageDown}", "November 2027", "2027"],
    ])(
        "moves focus with %s in the month grid",
        async (keys, expectedMonth, expectedYearPage) => {
            const user = userEvent.setup();
            renderNovember();
            screen.getByRole("button", { name: "November 2026" }).focus();
            await user.keyboard("{Enter}");
            await user.keyboard(keys);
            expect(getGrid(expectedYearPage)).toBeInTheDocument();
            expect(getCell(expectedMonth)).toHaveFocus();
        },
    );

    it("picks a month with Enter and focuses a day in it", async () => {
        const user = userEvent.setup();
        renderNovember();
        screen.getByRole("button", { name: "November 2026" }).focus();
        await user.keyboard("{Enter}{ArrowRight}{Enter}");
        expect(getGrid("December 2026")).toBeInTheDocument();
        expect(getCell("Tuesday, December 1, 2026")).toHaveFocus();
    });

    it.each([
        ["{ArrowLeft}", "2025", "2016 – 2027"],
        ["{ArrowUp}", "2022", "2016 – 2027"],
        ["{PageUp}", "2014", "2004 – 2015"],
        ["{End}", "2027", "2016 – 2027"],
    ])(
        "moves focus with %s in the year grid",
        async (keys, expectedYear, expectedPage) => {
            const user = userEvent.setup();
            renderNovember();
            await openYearView(user);
            getCell("2026").focus();
            await user.keyboard(keys);
            expect(getGrid(expectedPage)).toBeInTheDocument();
            expect(getCell(expectedYear)).toHaveFocus();
        },
    );

    it("picks a year with Enter and opens that year's months", async () => {
        const user = userEvent.setup();
        renderNovember();
        await openYearView(user);
        getCell("2026").focus();
        await user.keyboard("{PageUp}{Enter}");
        expect(getGrid("2014")).toBeInTheDocument();
        expect(getCell("January 2014")).toHaveFocus();
    });

    it("goes back one level with Escape without letting it bubble", async () => {
        const user = userEvent.setup();
        const handleParentKeyDown = jest.fn();
        renderWithTheme(
            <div onKeyDown={handleParentKeyDown}>
                <Calendar value={new Date(2026, 10, 15)} locale="en-US" />
            </div>,
        );
        await openYearView(user);
        getCell("2026").focus();
        await user.keyboard("{Escape}");
        expect(getGrid("2026")).toBeInTheDocument();
        await user.keyboard("{Escape}");
        expect(getGrid("November 2026")).toBeInTheDocument();
        expect(handleParentKeyDown).not.toHaveBeenCalled();
        await user.keyboard("{Escape}");
        expect(handleParentKeyDown).toHaveBeenCalledTimes(1);
    });
});
