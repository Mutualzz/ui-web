import { renderWithTheme } from "@test-utils";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TimePicker } from "./TimePicker";

const getColumn = (name: string) => screen.getByRole("listbox", { name });

const getOption = (columnName: string, optionName: string) =>
    within(getColumn(columnName)).getByRole("option", { name: optionName });

describe("TimePicker", () => {
    it("shows hours, minutes and AM/PM for a 12-hour cycle", () => {
        renderWithTheme(<TimePicker hourCycle="h12" locale="en-US" />);
        expect(screen.getAllByRole("listbox")).toHaveLength(3);
        const hourOptions = within(getColumn("Hours")).getAllByRole("option");
        expect(hourOptions).toHaveLength(12);
        expect(hourOptions[0]).toHaveTextContent("12");
        expect(hourOptions[1]).toHaveTextContent("01");
        expect(
            within(getColumn("Minutes")).getAllByRole("option"),
        ).toHaveLength(60);
        expect(getOption("AM/PM", "AM")).toBeInTheDocument();
        expect(getOption("AM/PM", "PM")).toBeInTheDocument();
    });

    it("shows 00-23 and no AM/PM for a 24-hour cycle", () => {
        renderWithTheme(<TimePicker hourCycle="h23" locale="en-US" />);
        expect(screen.getAllByRole("listbox")).toHaveLength(2);
        const hourOptions = within(getColumn("Hours")).getAllByRole("option");
        expect(hourOptions).toHaveLength(24);
        expect(hourOptions[0]).toHaveTextContent("00");
        expect(hourOptions[23]).toHaveTextContent("23");
    });

    it("uses the locale's hour cycle when none is given", () => {
        renderWithTheme(<TimePicker locale="de" />);
        expect(screen.getAllByRole("listbox")).toHaveLength(2);
    });

    it("marks the selected hour, minute and period", () => {
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        expect(getOption("Hours", "03")).toHaveAttribute(
            "aria-selected",
            "true",
        );
        expect(getOption("Minutes", "30")).toHaveAttribute(
            "aria-selected",
            "true",
        );
        expect(getOption("AM/PM", "PM")).toHaveAttribute(
            "aria-selected",
            "true",
        );
        expect(getOption("AM/PM", "AM")).toHaveAttribute(
            "aria-selected",
            "false",
        );
    });

    it("selects nothing when there is no value", () => {
        renderWithTheme(<TimePicker hourCycle="h12" locale="en-US" />);
        const selectedOptions = screen
            .getAllByRole("option")
            .filter(
                (option) => option.getAttribute("aria-selected") === "true",
            );
        expect(selectedOptions).toHaveLength(0);
    });

    it("keeps PM when picking an hour", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                onChange={handleChange}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        await user.click(getOption("Hours", "05"));
        expect(handleChange).toHaveBeenCalledWith(
            new Date(2026, 10, 27, 17, 30),
        );
    });

    it("maps 12 to midnight in AM and noon in PM", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        const { rerender } = renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 9, 15)}
                onChange={handleChange}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        await user.click(getOption("Hours", "12"));
        expect(handleChange).toHaveBeenLastCalledWith(
            new Date(2026, 10, 27, 0, 15),
        );

        rerender(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 15)}
                onChange={handleChange}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        await user.click(getOption("Hours", "12"));
        expect(handleChange).toHaveBeenLastCalledWith(
            new Date(2026, 10, 27, 12, 15),
        );
    });

    it("switches between AM and PM keeping the hour and minute", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                onChange={handleChange}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        await user.click(getOption("AM/PM", "AM"));
        expect(handleChange).toHaveBeenCalledWith(
            new Date(2026, 10, 27, 3, 30),
        );
    });

    it("keeps the hour when picking a minute", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                onChange={handleChange}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        await user.click(getOption("Minutes", "05"));
        expect(handleChange).toHaveBeenCalledWith(
            new Date(2026, 10, 27, 15, 5),
        );
    });

    it("builds on today's date when there is no value", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                onChange={handleChange}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        await user.click(getOption("Hours", "08"));
        const picked: Date = handleChange.mock.calls[0][0];
        const today = new Date();
        expect(picked.getHours()).toBe(8);
        expect(picked.getMinutes()).toBe(0);
        expect(picked.toDateString()).toBe(today.toDateString());
    });

    it("disables hours entirely before min but keeps the min hour", () => {
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 0)}
                min={new Date(2026, 10, 27, 14, 26)}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        expect(getOption("Hours", "13")).toHaveAttribute(
            "aria-disabled",
            "true",
        );
        expect(getOption("Hours", "14")).not.toHaveAttribute("aria-disabled");
    });

    it("disables minutes before min within the min hour", () => {
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 14, 40)}
                min={new Date(2026, 10, 27, 14, 26)}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        expect(getOption("Minutes", "25")).toHaveAttribute(
            "aria-disabled",
            "true",
        );
        expect(getOption("Minutes", "26")).not.toHaveAttribute("aria-disabled");
    });

    it("disables nothing on a later day than min", () => {
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 28, 9, 0)}
                min={new Date(2026, 10, 27, 14, 26)}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        const disabledOptions = screen
            .getAllByRole("option")
            .filter((option) => option.hasAttribute("aria-disabled"));
        expect(disabledOptions).toHaveLength(0);
    });

    it("disables AM when min is in the afternoon", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 0)}
                min={new Date(2026, 10, 27, 13, 0)}
                onChange={handleChange}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        const morning = getOption("AM/PM", "AM");
        expect(morning).toHaveAttribute("aria-disabled", "true");
        await user.click(morning);
        expect(handleChange).not.toHaveBeenCalled();
    });

    it("uses the locale's AM/PM words", () => {
        renderWithTheme(<TimePicker hourCycle="h12" locale="ar-EG" />);
        expect(getOption("AM/PM", "ص")).toBeInTheDocument();
        expect(getOption("AM/PM", "م")).toBeInTheDocument();
    });
});
