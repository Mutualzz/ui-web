import { renderWithTheme } from "@test-utils";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UiLabelsProvider } from "../UiLabels/UiLabels";
import { Input } from "./Input";

describe("Input date routing", () => {
    it.each([
        ["date", "2026-11-27", "Choose date", "11/27/2026"],
        [
            "datetime-local",
            "2026-11-27T15:30",
            "Choose date",
            "11/27/2026, 03:30 PM",
        ],
        ["time", "15:30", "Choose time", "03:30 PM"],
    ] as const)(
        "renders the themed picker for type %s",
        (type, value, buttonName, displayed) => {
            renderWithTheme(<Input type={type} value={value} locale="en-US" />);
            expect(screen.getByRole("textbox")).toHaveValue(displayed);
            expect(
                screen.getByRole("button", { name: buttonName }),
            ).toBeInTheDocument();
        },
    );

    it("passes the value string to onChange", async () => {
        const user = userEvent.setup();
        const handleChange = jest.fn();
        renderWithTheme(
            <Input type="date" onChange={handleChange} locale="en-US" />,
        );
        await user.type(screen.getByRole("textbox"), "3/15/2026");
        await user.tab();
        expect(handleChange).toHaveBeenCalledWith("2026-03-15");
    });

    it("still renders a plain text field for other types", () => {
        renderWithTheme(<Input type="email" placeholder="email" />);
        expect(screen.getByPlaceholderText("email")).toHaveAttribute(
            "type",
            "email",
        );
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
});

describe("UiLabelsProvider locale", () => {
    it("is used when no locale prop is given", () => {
        renderWithTheme(
            <UiLabelsProvider labels={{}} locale="de">
                <Input type="date" value="2026-11-27" />
            </UiLabelsProvider>,
        );
        expect(screen.getByRole("textbox")).toHaveValue("27.11.2026");
    });

    it("is overridden by an explicit locale prop", () => {
        renderWithTheme(
            <UiLabelsProvider labels={{}} locale="de">
                <Input type="date" value="2026-11-27" locale="en-US" />
            </UiLabelsProvider>,
        );
        expect(screen.getByRole("textbox")).toHaveValue("11/27/2026");
    });

    it("reaches the calendar and time columns inside the popover", async () => {
        const user = userEvent.setup();
        renderWithTheme(
            <UiLabelsProvider
                labels={{ chooseDate: "Datum auswählen" }}
                locale="de"
            >
                <Input type="datetime-local" value="2026-11-27T15:30" />
            </UiLabelsProvider>,
        );
        await user.click(
            screen.getByRole("button", { name: "Datum auswählen" }),
        );
        expect(
            await screen.findByRole("grid", { name: "November 2026" }),
        ).toBeInTheDocument();
        expect(screen.getAllByRole("columnheader")[0]).toHaveAttribute(
            "abbr",
            "Montag",
        );
        expect(screen.getAllByRole("listbox")).toHaveLength(2);
    });
});
