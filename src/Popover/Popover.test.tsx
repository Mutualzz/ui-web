import { renderWithTheme } from "@test-utils";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Popover } from "./Popover";

const NestedPopovers = () => (
    <>
        <button type="button">Somewhere else</button>
        <Popover trigger={<button type="button">Open outer</button>}>
            <span>Outer content</span>
            <Popover trigger={<button type="button">Open inner</button>}>
                <button type="button">Inner action</button>
            </Popover>
        </Popover>
    </>
);

describe("Popover click outside", () => {
    it("closes when clicking outside", async () => {
        const user = userEvent.setup();
        renderWithTheme(<NestedPopovers />);
        await user.click(screen.getByRole("button", { name: "Open outer" }));
        expect(await screen.findByText("Outer content")).toBeInTheDocument();
        await user.click(
            screen.getByRole("button", { name: "Somewhere else" }),
        );
        await waitFor(() =>
            expect(screen.queryByText("Outer content")).not.toBeInTheDocument(),
        );
    });

    it("stays open when clicking inside a nested popover's portal", async () => {
        const user = userEvent.setup();
        renderWithTheme(<NestedPopovers />);
        await user.click(screen.getByRole("button", { name: "Open outer" }));
        await user.click(
            await screen.findByRole("button", { name: "Open inner" }),
        );
        await user.click(
            await screen.findByRole("button", { name: "Inner action" }),
        );
        expect(screen.getByText("Outer content")).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Inner action" }),
        ).toBeInTheDocument();
    });

    it("closes both when clicking outside after using the nested popover", async () => {
        const user = userEvent.setup();
        renderWithTheme(<NestedPopovers />);
        await user.click(screen.getByRole("button", { name: "Open outer" }));
        await user.click(
            await screen.findByRole("button", { name: "Open inner" }),
        );
        await user.click(
            await screen.findByRole("button", { name: "Inner action" }),
        );
        await user.click(
            screen.getByRole("button", { name: "Somewhere else" }),
        );
        await waitFor(() => {
            expect(screen.queryByText("Outer content")).not.toBeInTheDocument();
            expect(
                screen.queryByRole("button", { name: "Inner action" }),
            ).not.toBeInTheDocument();
        });
    });

    it("closes only the nested popover when clicking in the outer one", async () => {
        const user = userEvent.setup();
        renderWithTheme(<NestedPopovers />);
        await user.click(screen.getByRole("button", { name: "Open outer" }));
        await user.click(
            await screen.findByRole("button", { name: "Open inner" }),
        );
        await screen.findByRole("button", { name: "Inner action" });
        await user.click(screen.getByText("Outer content"));
        await waitFor(() =>
            expect(
                screen.queryByRole("button", { name: "Inner action" }),
            ).not.toBeInTheDocument(),
        );
        expect(screen.getByText("Outer content")).toBeInTheDocument();
    });
});
