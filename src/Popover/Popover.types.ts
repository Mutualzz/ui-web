import type { CSSObject } from "@emotion/react";
import type { Responsive, Size, SizeValue } from "@mutualzz/ui-core";
import type { ReactNode } from "react";
import type { PaperProps } from "../Paper/Paper.types";

export type PopoverPlacement = "top" | "bottom" | "left" | "right";
export type PopoverAlign = "start" | "center" | "end";

export interface PopoverProps extends Omit<PaperProps, "content"> {
    size?: Responsive<Size | SizeValue | number>;
    trigger?: ReactNode;
    triggerCss?: CSSObject;
    fullWidth?: boolean;

    isOpen?: boolean;
    onOpenChange?: (open: boolean) => void;

    disablePortal?: boolean;

    closeOnClickOutside?: boolean;
    closeOnInteract?: boolean;

    autoFocus?: boolean;

    placement?: PopoverPlacement;
    align?: PopoverAlign;

    surfaceRole?: PaperProps["surfaceRole"];
}
