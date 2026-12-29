import { renderWithTheme } from "@test-utils";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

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

describe("Button", () => {
    it("renders with and without loading without React prop warnings", () => {
        renderWithTheme(<Button>Save</Button>);
        renderWithTheme(<Button loading>Saving</Button>);
        const propWarnings = consoleErrorMessages.filter((message) =>
            message.includes("non-boolean attribute"),
        );
        expect(propWarnings).toEqual([]);
    });

    it("is busy and disabled while loading", async () => {
        const user = userEvent.setup();
        const handleClick = jest.fn();
        renderWithTheme(
            <Button loading onClick={handleClick}>
                Save
            </Button>,
        );
        const button = screen.getByRole("button", { name: "Save" });
        expect(button).toHaveAttribute("aria-busy", "true");
        expect(button).toBeDisabled();
        await user.click(button);
        expect(handleClick).not.toHaveBeenCalled();
    });

    it.each([
        ["sm", 12],
        ["md", 14],
        ["lg", 16],
    ] as const)("keeps the %s spinner as big as the text", (size, pixels) => {
        renderWithTheme(
            <Button loading size={size}>
                Save
            </Button>,
        );
        expect(screen.getByRole("progressbar")).toHaveStyle({
            width: `${pixels}px`,
            height: `${pixels}px`,
        });
    });

    it("is clickable when not loading", async () => {
        const user = userEvent.setup();
        const handleClick = jest.fn();
        renderWithTheme(<Button onClick={handleClick}>Save</Button>);
        const button = screen.getByRole("button", { name: "Save" });
        expect(button).not.toHaveAttribute("aria-busy");
        await user.click(button);
        expect(handleClick).toHaveBeenCalledTimes(1);
    });
});
