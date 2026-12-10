import {
    resolveResponsiveMerge,
    resolveShapeValue,
    styled,
} from "@mutualzz/ui-core";
import { type ComponentProps, forwardRef, type MouseEvent } from "react";
import { resolveInputRootStyles } from "./InputRoot.helpers";
import type { InputRootProps } from "./InputRoot.types";

const InputRootStyled = styled("div")<InputRootProps>(
    ({
        theme,
        color = "neutral",
        textColor = "inherit",
        size = "md",
        variant = "outlined",
        error = false,
        readOnly = false,
        shape = "rounded",
        fullWidth,
        disabled,
    }) => ({
        ...resolveResponsiveMerge(
            theme,
            { color, textColor, size, variant, fullWidth, shape },
            ({ color: c, textColor: tc, variant: v, shape: sp }) => ({
                ...resolveInputRootStyles(theme, c, tc, error, readOnly)[v],
                borderRadius: resolveShapeValue(sp),
            }),
        ),
        ...(disabled && { opacity: 0.5, cursor: "not-allowed" }),

        display: "flex",
        alignItems: "center",
        gap: theme.spacing(1),

        width: fullWidth ? "100%" : "auto",
        minWidth: 0,
        flexShrink: 1,
        flexGrow: 0,
        boxSizing: "border-box",
        overflow: "hidden",
        lineHeight: 1,

        transition: "all 0.3s ease",
    }),
);

InputRootStyled.displayName = "InputRootStyled";

const focusFieldOnRootPress = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.target !== event.currentTarget) return;
    const field = event.currentTarget.querySelector("input");
    if (!field || field.disabled) return;
    event.preventDefault();
    field.focus();
};

const InputRoot = forwardRef<
    HTMLDivElement,
    ComponentProps<typeof InputRootStyled>
>((props, ref) => (
    <InputRootStyled ref={ref} {...props} onMouseDown={focusFieldOnRootPress} />
));

InputRoot.displayName = "InputRoot";

export { InputRoot };
