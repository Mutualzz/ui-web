import { renderWithTheme } from "@test-utils";
import { fireEvent, screen } from "@testing-library/react";
import { Input } from "../Input/Input";
import { Textarea } from "../Textarea/Textarea";

describe("Field focus from the frame", () => {
    it("focuses the input when its frame is pressed", () => {
        renderWithTheme(<Input endDecorator={<span>decorator</span>} />);
        const field = screen.getByRole("textbox");
        fireEvent.mouseDown(field.parentElement as HTMLElement);
        expect(field).toHaveFocus();
    });

    it("leaves the input alone when a decorator is pressed", () => {
        renderWithTheme(<Input endDecorator={<span>decorator</span>} />);
        fireEvent.mouseDown(screen.getByText("decorator"));
        expect(screen.getByRole("textbox")).not.toHaveFocus();
    });

    it("does not focus a disabled input", () => {
        renderWithTheme(<Input disabled />);
        const field = screen.getByRole("textbox");
        fireEvent.mouseDown(field.parentElement as HTMLElement);
        expect(field).not.toHaveFocus();
    });

    it("focuses the textarea when its frame is pressed", () => {
        renderWithTheme(<Textarea />);
        const field = screen.getByRole("textbox");
        fireEvent.mouseDown(field.parentElement as HTMLElement);
        expect(field).toHaveFocus();
    });
});
