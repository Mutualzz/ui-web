import type { CSSObject } from "@emotion/react";
import type { ColorLike } from "@mutualzz/ui-core";
import type { HTMLAttributes } from "react";

export interface ColorPickerProps extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onChange" | "color"
> {
    /**
     * A solid color or a CSS linear gradient.
     */
    value?: ColorLike;

    /**
     * Called with a hex color, or a CSS linear gradient in gradient mode.
     */
    onChange?: (value: ColorLike) => void;

    /**
     * Shows the Solid | Gradient switch.
     * @default false
     */
    allowGradient?: boolean;

    css?: CSSObject;
}
