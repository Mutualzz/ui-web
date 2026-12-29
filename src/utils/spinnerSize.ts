import type { Theme } from "@emotion/react";
import {
    resolveSize,
    type Responsive,
    type Size,
    type SizeValue,
} from "@mutualzz/ui-core";

type ButtonSize = Size | SizeValue | number;

export const resolveSpinnerSize = (
    theme: Theme,
    size: Responsive<ButtonSize>,
    sizeMap: Record<Size, number>,
): Responsive<number> =>
    typeof size === "object"
        ? Object.fromEntries(
              Object.entries(size).map(([breakpoint, value]) => [
                  breakpoint,
                  resolveSize(theme, value, sizeMap),
              ]),
          )
        : resolveSize(theme, size, sizeMap);
