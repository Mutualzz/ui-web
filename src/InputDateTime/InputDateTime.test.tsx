import { renderWithTheme } from "@test-utils";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent, {
    PointerEventsCheckLevel,
} from "@testing-library/user-event";
import { InputDateTime } from "./InputDateTime";

const getField = () => screen.getByRole("textbox");

const setupUser = () =>
    userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });

describe("InputDateTime display", () => {
    it.each([
        ["date", "2026-11-27", "en-US", undefined, "11/27/2026"],
        ["date", "2026-11-27", "de", undefined, "27.11.2026"],
        [
            "datetime-local",
            "2026-11-27T15:30",
            "en-US",
            undefined,
            "11/27/2026, 03:30 PM",
        ],
        [
            "datetime-local",
            "2026-11-27T15:30",
            "en-US",
            "h23",
            "11/27/2026, 15:30",
        ],
        ["time", "15:30", "de", undefined, "15:30"],
    ] as const)(
        "shows %s %s in %s (%s) as %s",
        (type, value, locale, hourCycle, expected) => {
            renderWithTheme(
                <InputDateTime
                    type={type}
                    value={value}
                    locale={locale}
                    hourCycle={hourCycle}
                />,
            );
            expect(getField()).toHaveValue(expected);
        },
    );

    it("shows an empty field for an empty or invalid value", () => {
        renderWithTheme(
            <InputDateTime type="date" value="2026-02-31" locale="en-US" />,
        );
        expect(getField()).toHaveValue("");
    });

    it("updates when the controlled value changes", () => {
        const { rerender } = renderWithTheme(
            <InputDateTime type="date" value="2026-11-27" locale="en-US" />,
        );
        rerender(
            <InputDateTime type="date" value="2027-01-02" locale="en-US" />,
        );
        expect(getField()).toHaveValue("01/02/2027");
    });
});

describe("InputDateTime typing", () => {
    it("commits typed text on blur", async () => {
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
        expect(handleChange).not.toHaveBeenCalled();
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("2026-03-15");
        expect(getField()).toHaveValue("03/15/2026");
    });

    it("commits typed text on Enter", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="datetime-local"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.type(getField(), "12/25/2026 3:30 pm{Enter}");
        expect(handleChange).toHaveBeenCalledWith("2026-12-25T15:30");
        expect(getField()).toHaveValue("12/25/2026, 03:30 PM");
    });

    it("reverts invalid text without calling onChange", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-27"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.clear(getField());
        await user.type(getField(), "2/31/2026");
        await user.tab();
        expect(handleChange).not.toHaveBeenCalled();
        expect(getField()).toHaveValue("11/27/2026");
    });

    it("commits an empty string when the field is cleared", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-27"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.clear(getField());
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("");
    });

    it("does not call onChange when the committed value is unchanged", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-27"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.click(getField());
        await user.tab();
        expect(handleChange).not.toHaveBeenCalled();
    });

    it("clamps a typed date to max", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                max="2026-11-27"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.type(getField(), "12/25/2030");
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("2026-11-27");
    });

    it("keeps a typed date that is inside max", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                max="2026-11-27"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.type(getField(), "3/15/2026");
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("2026-03-15");
    });

    it("clamps a typed datetime to min", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="datetime-local"
                min="2026-11-27T14:26"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.type(getField(), "1/1/2020 10:00 am");
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("2026-11-27T14:26");
    });

    it("works as a controlled field", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                value="2026-11-27"
                onChange={handleChange}
                locale="en-US"
            />,
        );
        await user.clear(getField());
        await user.type(getField(), "1/2/2027");
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("2027-01-02");
    });

    it("forwards onBlur and onKeyDown", async () => {
        const user = setupUser();
        const handleBlur = jest.fn();
        const handleKeyDown = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="date"
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                locale="en-US"
            />,
        );
        await user.type(getField(), "1");
        await user.tab();
        expect(handleKeyDown).toHaveBeenCalled();
        expect(handleBlur).toHaveBeenCalled();
    });
});

describe("InputDateTime picker", () => {
    it("opens a calendar and closes after picking a day for type date", async () => {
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
        await user.click(screen.getByRole("button", { name: "Choose date" }));
        const grid = await screen.findByRole("grid", { name: "November 2026" });
        expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
        await user.click(
            within(grid).getByRole("gridcell", {
                name: "Friday, November 20, 2026",
            }),
        );
        expect(handleChange).toHaveBeenCalledWith("2026-11-20");
        expect(getField()).toHaveValue("11/20/2026");
        await waitFor(() =>
            expect(screen.queryByRole("grid")).not.toBeInTheDocument(),
        );
    });

    it("passes min and max to the calendar", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-15"
                min="2026-11-10"
                max="2026-11-20"
                locale="en-US"
            />,
        );
        await user.click(screen.getByRole("button", { name: "Choose date" }));
        await screen.findByRole("grid");
        expect(
            screen.getByRole("gridcell", {
                name: "Thursday, November 5, 2026",
            }),
        ).toHaveAttribute("aria-disabled", "true");
        expect(
            screen.getByRole("gridcell", {
                name: "Wednesday, November 25, 2026",
            }),
        ).toHaveAttribute("aria-disabled", "true");
    });

    it("shows calendar and time for datetime-local and stays open until Done", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="datetime-local"
                defaultValue="2026-11-15T09:45"
                onChange={handleChange}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        await user.click(screen.getByRole("button", { name: "Choose date" }));
        await screen.findByRole("grid");

        await user.click(
            screen.getByRole("gridcell", { name: "Friday, November 20, 2026" }),
        );
        expect(handleChange).toHaveBeenLastCalledWith("2026-11-20T09:45");
        expect(screen.getByRole("grid")).toBeInTheDocument();

        await user.click(
            within(screen.getByRole("listbox", { name: "Hours" })).getByRole(
                "option",
                { name: "18" },
            ),
        );
        expect(handleChange).toHaveBeenLastCalledWith("2026-11-20T18:45");
        expect(getField()).toHaveValue("11/20/2026, 18:45");

        await user.click(screen.getByRole("button", { name: "Done" }));
        await waitFor(() =>
            expect(screen.queryByRole("grid")).not.toBeInTheDocument(),
        );
    });

    it("clamps a picked time to min", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="datetime-local"
                defaultValue="2026-11-27T15:40"
                min="2026-11-27T14:26"
                onChange={handleChange}
                hourCycle="h23"
                locale="en-US"
            />,
        );
        await user.click(screen.getByRole("button", { name: "Choose date" }));
        await screen.findByRole("grid");
        await user.click(
            within(screen.getByRole("listbox", { name: "Hours" })).getByRole(
                "option",
                { name: "14" },
            ),
        );
        expect(handleChange).toHaveBeenLastCalledWith("2026-11-27T14:40");
        await user.click(
            within(screen.getByRole("listbox", { name: "Minutes" })).getByRole(
                "option",
                { name: "10" },
            ),
        );
        expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it("shows only the time columns for type time", async () => {
        const user = setupUser();
        const handleChange = jest.fn();
        renderWithTheme(
            <InputDateTime
                type="time"
                defaultValue="09:15"
                onChange={handleChange}
                hourCycle="h12"
                locale="en-US"
            />,
        );
        expect(
            screen.queryByRole("button", { name: "Choose date" }),
        ).not.toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Choose time" }));
        await screen.findByRole("listbox", { name: "Hours" });
        expect(screen.queryByRole("grid")).not.toBeInTheDocument();
        await user.click(
            within(screen.getByRole("listbox", { name: "AM/PM" })).getByRole(
                "option",
                { name: "PM" },
            ),
        );
        expect(handleChange).toHaveBeenCalledWith("21:15");
        expect(getField()).toHaveValue("09:15 PM");
    });

    it("closes on Escape", async () => {
        const user = setupUser();
        renderWithTheme(
            <InputDateTime
                type="date"
                defaultValue="2026-11-15"
                locale="en-US"
            />,
        );
        await user.click(screen.getByRole("button", { name: "Choose date" }));
        await screen.findByRole("grid");
        await user.keyboard("{Escape}");
        await waitFor(() =>
            expect(screen.queryByRole("grid")).not.toBeInTheDocument(),
        );
    });

    it("does not open while disabled", async () => {
        const user = setupUser();
        renderWithTheme(<InputDateTime type="date" disabled locale="en-US" />);
        const button = screen.getByRole("button", { name: "Choose date" });
        expect(button).toBeDisabled();
        expect(getField()).toBeDisabled();
        await user.click(button);
        expect(screen.queryByRole("grid")).not.toBeInTheDocument();
    });

    it("replaces the picker button with a custom endDecorator", () => {
        renderWithTheme(
            <InputDateTime
                type="date"
                endDecorator={<span>custom</span>}
                locale="en-US"
            />,
        );
        expect(screen.getByText("custom")).toBeInTheDocument();
        expect(
            screen.queryByRole("button", { name: "Choose date" }),
        ).not.toBeInTheDocument();
    });
});
