import { renderWithTheme } from "@test-utils";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent, {
    PointerEventsCheckLevel,
} from "@testing-library/user-event";
import { InputDateTime } from "./InputDateTime";

const getField = () => screen.getByRole("textbox");

const getDay = (fullDate: string) =>
    screen.getByRole("gridcell", { name: fullDate });

const getPickerButton = (name: string) => screen.getByRole("button", { name });

const setupUser = () =>
    userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });

describe("InputDateTime keyboard", () => {
    it("moves focus to the selected day when the calendar opens", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-15"
                locale="en-US"
            />,
        );
        await user.click(getPickerButton("Choose date"));
        await waitFor(() =>
            expect(getDay("Sunday, November 15, 2026")).toHaveFocus(),
        );
    });

    it("moves focus to the hours column for type time", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="time"
                defaultValue="09:15"
                hourCycle="h23"
                locale="en-US"
            />,
        );
        await user.click(getPickerButton("Choose time"));
        await waitFor(() =>
            expect(
                within(
                    screen.getByRole("listbox", { name: "Hours" }),
                ).getByRole("option", { name: "09" }),
            ).toHaveFocus(),
        );
    });

    it("opens with Alt+ArrowDown and picks a day with the keyboard", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-15"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.click(getField());
        await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await waitFor(() =>
            expect(getDay("Sunday, November 15, 2026")).toHaveFocus(),
        );
        await user.keyboard("{ArrowRight}{Enter}");
        expect(handleChange).toHaveBeenCalledWith("2026-11-16");
        await waitFor(() =>
            expect(screen.queryByRole("grid")).not.toBeInTheDocument(),
        );
        expect(getPickerButton("Choose date")).toHaveFocus();
    });

    it("commits typed text before opening with Alt+ArrowDown", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.type(getField(), "3/15/2026");
        await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
        expect(handleChange).toHaveBeenCalledWith("2026-03-15");
        await waitFor(() =>
            expect(getDay("Sunday, March 15, 2026")).toHaveFocus(),
        );
    });

    it("ignores Alt+ArrowDown when a custom endDecorator replaces the picker", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="date"
                endDecorator={<span>custom</span>}
                locale="en-US"
            />,
        );
        await user.click(getField());
        await user.keyboard("{Alt>}{ArrowDown}{/Alt}");
        expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    });

    it("returns focus to the button after Done", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="datetime-local"
                defaultValue="2026-11-15T09:45"
                hourCycle="h23"
                locale="en-US"
            />,
        );
        await user.click(getPickerButton("Choose date"));
        await screen.findByRole("grid");
        await user.click(screen.getByRole("button", { name: "Done" }));
        await waitFor(() =>
            expect(screen.queryByRole("grid")).not.toBeInTheDocument(),
        );
        expect(getPickerButton("Choose date")).toHaveFocus();
    });

    it("returns focus to the button after Escape", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-15"
                locale="en-US"
            />,
        );
        await user.click(getPickerButton("Choose date"));
        await waitFor(() =>
            expect(getDay("Sunday, November 15, 2026")).toHaveFocus(),
        );
        await user.keyboard("{Escape}");
        await waitFor(() =>
            expect(screen.queryByRole("grid")).not.toBeInTheDocument(),
        );
        expect(getPickerButton("Choose date")).toHaveFocus();
    });
});
