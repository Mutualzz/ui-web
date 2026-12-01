import { renderWithTheme } from "@test-utils";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TimePicker } from "./TimePicker";

const getOption = (columnName: string, optionName: string) =>
    within(screen.getByRole("listbox", { name: columnName })).getByRole(
        "option",
        { name: optionName },
    );

const getTabbableOptionTexts = () =>
    screen
        .getAllByRole("option")
        .filter((option) => option.getAttribute("tabindex") === "0")
        .map((option) => option.textContent);

describe("TimePicker keyboard", () => {
    it("has one tabbable option per column, on the selection", () => {
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        expect(getTabbableOptionTexts()).toEqual(["03", "30", "PM"]);
    });

    it("makes the first option tabbable when there is no value", () => {
        renderWithTheme(<TimePicker hourCycle="h12" locale="en-US" />);
        expect(getTabbableOptionTexts()).toEqual(["12", "00", "AM"]);
    });

    it("moves between columns with Tab", async () => {
        const user = userEvent.setup();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        await user.tab();
        expect(getOption("Hours", "03")).toHaveFocus();
        await user.tab();
        expect(getOption("Minutes", "30")).toHaveFocus();
        await user.tab();
        expect(getOption("AM/PM", "PM")).toHaveFocus();
    });

    it.each([
        ["{ArrowDown}", "16", new Date(2026, 10, 27, 16, 30)],
        ["{ArrowUp}", "14", new Date(2026, 10, 27, 14, 30)],
        ["{Home}", "00", new Date(2026, 10, 27, 0, 30)],
        ["{End}", "23", new Date(2026, 10, 27, 23, 30)],
    ])(
        "selects and focuses with %s in the hours column",
        async (key, expectedOption, expectedDate) => {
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
            getOption("Hours", "15").focus();
            await user.keyboard(key);
            expect(getOption("Hours", expectedOption)).toHaveFocus();
            expect(handleChange).toHaveBeenCalledWith(expectedDate);
        },
    );

    it("stops at the ends instead of wrapping", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 0, 30)}
                onChange={handleChange}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        getOption("Hours", "00").focus();
        await user.keyboard("{ArrowUp}");
        expect(getOption("Hours", "00")).toHaveFocus();
        expect(handleChange).not.toHaveBeenCalled();
    });

    it("skips disabled options", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 14, 30)}
                min={new Date(2026, 10, 27, 14, 26)}
                onChange={handleChange}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        getOption("Minutes", "30").focus();
        await user.keyboard("{Home}");
        expect(getOption("Minutes", "26")).toHaveFocus();
        expect(handleChange).toHaveBeenCalledWith(
            new Date(2026, 10, 27, 14, 26),
        );
    });

    it.each([["{Enter}"], [" "]])(
        "selects the focused option with %j",
        async (selectKey) => {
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
            getOption("Minutes", "05").focus();
            await user.keyboard(selectKey);
            expect(handleChange).toHaveBeenCalledWith(
                new Date(2026, 10, 27, 15, 5),
            );
        },
    );

    it("marks the hour for autofocus only when asked", () => {
        const { rerender } = renderWithTheme(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        expect(document.querySelector("[data-autofocus]")).toBeNull();
        rerender(
            <TimePicker
                value={new Date(2026, 10, 27, 15, 30)}
                hourCycle="h23"
                locale="en-US"
                autoFocus
            />,
        );
        expect(document.querySelector("[data-autofocus]")).toBe(
            getOption("Hours", "15"),
        );
    });
});
