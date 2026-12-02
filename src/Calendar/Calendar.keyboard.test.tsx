import { renderWithTheme } from "@test-utils";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Calendar } from "./Calendar";
import type { CalendarProps } from "./Calendar.types";

const getDay = (fullDate: string) =>
    screen.getByRole("gridcell", { name: fullDate });

const getTabbableDays = () =>
    screen
        .getAllByRole("gridcell")
        .filter((cell) => cell.getAttribute("tabindex") === "0");

const renderNovember = (props: Partial<CalendarProps> = {}) =>
    renderWithTheme(
        <Calendar value={new Date(2026, 10, 15)} locale="en-US" {...props} />,
    );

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

describe("Calendar keyboard", () => {
    it("has exactly one tabbable day, the selected one", () => {
        renderNovember();
        const tabbableDays = getTabbableDays();
        expect(tabbableDays).toHaveLength(1);
        expect(tabbableDays[0]).toHaveAccessibleName(
            "Sunday, November 15, 2026",
        );
    });

    it("reaches the grid with Tab after the header controls", async () => {
        const user = userEvent.setup();
        renderNovember();
        await user.tab();
        expect(
            screen.getByRole("button", { name: "Previous month" }),
        ).toHaveFocus();
        await user.tab();
        expect(
            screen.getByRole("button", { name: "November 2026" }),
        ).toHaveFocus();
        await user.tab();
        expect(
            screen.getByRole("button", { name: "Next month" }),
        ).toHaveFocus();
        await user.tab();
        expect(getDay("Sunday, November 15, 2026")).toHaveFocus();
    });

    it.each([
        ["{ArrowRight}", "Monday, November 16, 2026"],
        ["{ArrowLeft}", "Saturday, November 14, 2026"],
        ["{ArrowDown}", "Sunday, November 22, 2026"],
        ["{ArrowUp}", "Sunday, November 8, 2026"],
        ["{Home}", "Sunday, November 15, 2026"],
        ["{End}", "Saturday, November 21, 2026"],
        ["{PageDown}", "Tuesday, December 15, 2026"],
        ["{PageUp}", "Thursday, October 15, 2026"],
        ["{Shift>}{PageDown}{/Shift}", "Monday, November 15, 2027"],
        ["{Shift>}{PageUp}{/Shift}", "Saturday, November 15, 2025"],
    ])("moves focus with %s", async (keys, expectedDay) => {
        const user = userEvent.setup();
        renderNovember();
        getDay("Sunday, November 15, 2026").focus();
        await user.keyboard(keys);
        expect(getDay(expectedDay)).toHaveFocus();
        expect(getTabbableDays()).toEqual([getDay(expectedDay)]);
    });

    it("uses the week start for Home and End", async () => {
        const user = userEvent.setup();
        renderNovember({ value: new Date(2026, 10, 18), weekStartsOn: 1 });
        getDay("Wednesday, November 18, 2026").focus();
        await user.keyboard("{Home}");
        expect(getDay("Monday, November 16, 2026")).toHaveFocus();
        await user.keyboard("{End}");
        expect(getDay("Sunday, November 22, 2026")).toHaveFocus();
    });

    it("switches the shown month when focus leaves it", async () => {
        const user = userEvent.setup();
        renderNovember({ value: new Date(2026, 10, 29) });
        getDay("Sunday, November 29, 2026").focus();
        await user.keyboard("{ArrowDown}");
        expect(
            screen.getByRole("grid", { name: "December 2026" }),
        ).toBeInTheDocument();
        expect(getDay("Sunday, December 6, 2026")).toHaveFocus();
    });

    it("moves focus without changing the value", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderNovember({ onChange: handleChange });
        getDay("Sunday, November 15, 2026").focus();
        await user.keyboard("{ArrowRight}{ArrowDown}{PageDown}");
        expect(handleChange).not.toHaveBeenCalled();
    });

    it.each([["{Enter}"], [" "]])(
        "selects the focused day with %j, keeping the time",
        async (selectKey) => {
            const user = userEvent.setup();
            const handleChange = jest.fn();
            renderNovember({
                value: new Date(2026, 10, 15, 9, 45),
                onChange: handleChange,
            });
            getDay("Sunday, November 15, 2026").focus();
            await user.keyboard("{ArrowRight}");
            await user.keyboard(selectKey);
            expect(handleChange).toHaveBeenCalledWith(
                new Date(2026, 10, 16, 9, 45),
            );
        },
    );

    it("lets focus reach a disabled day but not select it", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderNovember({ min: new Date(2026, 10, 15), onChange: handleChange });
        getDay("Sunday, November 15, 2026").focus();
        await user.keyboard("{ArrowLeft}{Enter}");
        expect(getDay("Saturday, November 14, 2026")).toHaveFocus();
        expect(handleChange).not.toHaveBeenCalled();
    });

    it("makes a day in the shown month tabbable after using the arrows", async () => {
        const user = userEvent.setup();
        renderNovember();
        await user.click(screen.getByRole("button", { name: "Next month" }));
        const tabbableDays = getTabbableDays();
        expect(tabbableDays).toHaveLength(1);
        expect(tabbableDays[0]).toHaveAccessibleName(
            "Tuesday, December 1, 2026",
        );
    });

    it("marks the tabbable day for autofocus only when asked", () => {
        const { rerender } = renderNovember();
        expect(document.querySelector("[data-autofocus]")).toBeNull();
        rerender(
            <Calendar
                value={new Date(2026, 10, 15)}
                locale="en-US"
                autoFocus
            />,
        );
        expect(document.querySelector("[data-autofocus]")).toBe(
            getDay("Sunday, November 15, 2026"),
        );
    });
});
