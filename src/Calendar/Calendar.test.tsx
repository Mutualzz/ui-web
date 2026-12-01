import { renderWithTheme } from "@test-utils";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Calendar } from "./Calendar";

const getDay = (fullDate: string) =>
    screen.getByRole("gridcell", { name: fullDate });

describe("Calendar", () => {
    it("shows the month of the value with a six-week grid", () => {
        renderWithTheme(
            <Calendar value={new Date(2026, 10, 15)} locale="en-US" />,
        );
        expect(
            screen.getByRole("grid", { name: "November 2026" }),
        ).toBeInTheDocument();
        expect(screen.getAllByRole("gridcell")).toHaveLength(42);
    });

    it("starts on defaultMonth when there is no value", () => {
        renderWithTheme(
            <Calendar defaultMonth={new Date(2027, 2, 10)} locale="en-US" />,
        );
        expect(
            screen.getByRole("grid", { name: "March 2027" }),
        ).toBeInTheDocument();
    });

    it("marks the selected day and only that day", () => {
        renderWithTheme(
            <Calendar value={new Date(2026, 10, 15)} locale="en-US" />,
        );
        expect(getDay("Sunday, November 15, 2026")).toHaveAttribute(
            "aria-selected",
            "true",
        );
        const selectedDays = screen
            .getAllByRole("gridcell")
            .filter((cell) => cell.getAttribute("aria-selected") === "true");
        expect(selectedDays).toHaveLength(1);
    });

    it("orders weekday headers from the week start", () => {
        renderWithTheme(
            <Calendar
                value={new Date(2026, 10, 15)}
                locale="en-US"
                weekStartsOn={1}
            />,
        );
        const headers = screen.getAllByRole("columnheader");
        expect(headers[0]).toHaveAttribute("abbr", "Monday");
        expect(headers[6]).toHaveAttribute("abbr", "Sunday");
    });

    it("marks days from neighbouring months as outside", () => {
        renderWithTheme(
            <Calendar
                value={new Date(2026, 10, 15)}
                locale="en-US"
                weekStartsOn={1}
            />,
        );
        expect(getDay("Monday, October 26, 2026")).toHaveAttribute(
            "data-outside",
            "true",
        );
        expect(getDay("Sunday, November 1, 2026")).toHaveAttribute(
            "data-outside",
            "false",
        );
    });

    it("keeps the current time when a new day is picked", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <Calendar
                value={new Date(2026, 10, 15, 9, 45)}
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.click(getDay("Friday, November 20, 2026"));
        expect(handleChange).toHaveBeenCalledWith(
            new Date(2026, 10, 20, 9, 45),
        );
    });

    it("uses midnight when there is no value yet", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <Calendar
                defaultMonth={new Date(2026, 10, 1)}
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.click(getDay("Friday, November 20, 2026"));
        expect(handleChange).toHaveBeenCalledWith(new Date(2026, 10, 20, 0, 0));
    });

    it("ignores clicks on days outside min and max", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <Calendar
                value={new Date(2026, 10, 15)}
                min={new Date(2026, 10, 10)}
                max={new Date(2026, 10, 20)}
                onChange={handleChange}
                locale="en-US"
            />,
        );
        const beforeMin = getDay("Thursday, November 5, 2026");
        const afterMax = getDay("Wednesday, November 25, 2026");
        expect(beforeMin).toHaveAttribute("aria-disabled", "true");
        expect(afterMax).toHaveAttribute("aria-disabled", "true");
        await user.click(beforeMin);
        await user.click(afterMax);
        expect(handleChange).not.toHaveBeenCalled();
    });

    it("clamps to min when the kept time is earlier than min on the min day", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        const min = new Date(2026, 10, 20, 14, 30);
        renderWithTheme(
            <Calendar
                value={new Date(2026, 10, 25, 8, 0)}
                min={min}
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.click(getDay("Friday, November 20, 2026"));
        expect(handleChange).toHaveBeenCalledWith(min);
    });

    it("moves between months with the arrow buttons", async () => {
        const user = userEvent.setup();
        renderWithTheme(
            <Calendar value={new Date(2026, 10, 15)} locale="en-US" />,
        );
        await user.click(screen.getByRole("button", { name: "Next month" }));
        expect(
            screen.getByRole("grid", { name: "December 2026" }),
        ).toBeInTheDocument();
        await user.click(
            screen.getByRole("button", { name: "Previous month" }),
        );
        await user.click(
            screen.getByRole("button", { name: "Previous month" }),
        );
        expect(
            screen.getByRole("grid", { name: "October 2026" }),
        ).toBeInTheDocument();
    });

    it("disables the arrows that would leave the min/max range", () => {
        renderWithTheme(
            <Calendar
                value={new Date(2026, 10, 15)}
                min={new Date(2026, 10, 1)}
                max={new Date(2026, 10, 30)}
                locale="en-US"
            />,
        );
        expect(
            screen.getByRole("button", { name: "Previous month" }),
        ).toBeDisabled();
        expect(
            screen.getByRole("button", { name: "Next month" }),
        ).toBeDisabled();
    });

    it("follows the value when it moves to another month", () => {
        const { rerender } = renderWithTheme(
            <Calendar value={new Date(2026, 10, 15)} locale="en-US" />,
        );
        rerender(<Calendar value={new Date(2027, 0, 3)} locale="en-US" />);
        expect(
            screen.getByRole("grid", { name: "January 2027" }),
        ).toBeInTheDocument();
    });

    it("keeps the browsed month when the value changes within its month", async () => {
        const user = userEvent.setup();
        const { rerender } = renderWithTheme(
            <Calendar value={new Date(2026, 10, 15)} locale="en-US" />,
        );
        await user.click(screen.getByRole("button", { name: "Next month" }));
        rerender(<Calendar value={new Date(2026, 10, 16)} locale="en-US" />);
        expect(
            screen.getByRole("grid", { name: "December 2026" }),
        ).toBeInTheDocument();
    });

    it("names months and weekdays in the given locale", () => {
        renderWithTheme(
            <Calendar value={new Date(2026, 10, 15)} locale="de" />,
        );
        expect(
            screen.getByRole("grid", { name: "November 2026" }),
        ).toBeInTheDocument();
        expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute(
            "abbr",
            "Montag",
        );
    });
});
