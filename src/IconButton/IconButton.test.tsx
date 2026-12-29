import { renderWithTheme } from "@test-utils";
import { screen } from "@testing-library/react";
import userEvent, {
    PointerEventsCheckLevel,
} from "@testing-library/user-event";
import { IconButton } from "./IconButton";

const consoleErrorMessages: string[] = [];
let consoleErrorSpy: jest.SpyInstance;

beforeAll(() => {
    consoleErrorSpy = jest
        .spyOn(console, "error")
        .mockImplementation((...messageParts: unknown[]) => {
            consoleErrorMessages.push(messageParts.map(String).join(" "));
        });
});

afterAll(() => {
    consoleErrorSpy.mockRestore();
});

describe("IconButton", () => {
    it("renders with and without loading without React prop warnings", () => {
        renderWithTheme(<IconButton aria-label="Close">×</IconButton>);
        renderWithTheme(
            <IconButton aria-label="Closing" loading>
                ×
            </IconButton>,
        );
        const propWarnings = consoleErrorMessages.filter((message) =>
            message.includes("non-boolean attribute"),
        );
        expect(propWarnings).toEqual([]);
    });

    it.each([
        ["sm", 16],
        ["md", 20],
        ["lg", 24],
    ] as const)("keeps the %s spinner as big as the icon", (size, pixels) => {
        renderWithTheme(
            <IconButton aria-label="Close" loading size={size}>
                <svg />
            </IconButton>,
        );
        expect(screen.getByRole("progressbar")).toHaveStyle({
            width: `${pixels}px`,
            height: `${pixels}px`,
        });
    });

    it("is busy and disabled while loading", async () => {
        const user = userEvent.setup({
            pointerEventsCheck: PointerEventsCheckLevel.Never,
        });
        const handleClick = jest.fn();
        renderWithTheme(
            <IconButton aria-label="Close" loading onClick={handleClick}>
                ×
            </IconButton>,
        );
        const button = screen.getByRole("button", { name: "Close" });
        expect(button).toHaveAttribute("aria-busy", "true");
        expect(button).toBeDisabled();
        await user.click(button);
        expect(handleClick).not.toHaveBeenCalled();
    });

    it("defaults to type button so it never submits a form", () => {
        renderWithTheme(<IconButton aria-label="Close">×</IconButton>);
        expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute(
            "type",
            "button",
        );
    });
});
