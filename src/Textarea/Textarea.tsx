import {
    resolveResponsiveMerge,
    resolveShapeValue,
    styled,
} from "@mutualzz/ui-core";
import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useLayoutEffect,
    useRef,
} from "react";
import {
    resolveTextareaInputSize,
    resolveTextareaSize,
    resolveTextareaStyles,
} from "./Textarea.helpers";
import { type TextareaProps } from "./Textarea.types";

const TextareaRoot = styled("div")<TextareaProps>(
    ({
        theme,
        color = "neutral",
        textColor = "inherit",
        size = "md",
        variant = "outlined",
        shape = "rounded",
        disabled,
    }) => ({
        ...resolveResponsiveMerge(
            theme,
            { size, color, textColor, variant, shape },
            ({ color: c, textColor: tc, size: s, variant: v, shape: sp }) => ({
                ...resolveTextareaSize(theme, s),
                ...resolveTextareaStyles(theme, c, tc)[v],
                borderRadius: resolveShapeValue(sp),
            }),
        ),

        ...(disabled && {
            opacity: 0.5,
            cursor: "not-allowed",
        }),

        display: "flex",
        alignItems: "flex-start",
        gap: "0.375em",
        borderRadius: 8,
        boxSizing: "border-box",
        minWidth: 0,
        width: "100%",
        lineHeight: 1.5,
        transition: "all 0.3s ease",
    }),
);

TextareaRoot.displayName = "TextareaRoot";

const TextareaInput = styled("textarea")<TextareaProps>(
    ({ theme, size = "md", resizable, shape = "rounded" }) => ({
        ...resolveResponsiveMerge(
            theme,
            { size, shape },
            ({ size: s, shape: sp }) => ({
                ...resolveTextareaInputSize(theme, s),
                borderRadius: resolveShapeValue(sp),
            }),
        ),
        flex: 1,
        width: "100%",
        minWidth: 0,
        border: "none",
        outline: "none",
        background: "transparent",
        color: "inherit",
        font: "inherit",
        lineHeight: 1.5,
        resize: resizable ? "both" : "none",
    }),
);

TextareaInput.displayName = "TextareaInput";

/**
 * Textarea component for entering multi-line text.
 * It supports various styles, sizes, and states.
 * The component can be resizable or fixed height based on the `resizable` prop.
 * It automatically adjusts its height based on the content when `resizable` is false.
 * It can also have a minimum and maximum number of rows defined by `minRows` and `maxRows` props.
 */
const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
    (
        {
            color = "neutral",
            textColor = "inherit",
            variant = "outlined",
            size = "md",
            disabled = false,
            resizable = false,
            minRows = 1,
            maxRows,
            shape = "rounded",
            ...props
        },
        ref,
    ) => {
        const internalRef = useRef<HTMLTextAreaElement>(null);
        useImperativeHandle(
            ref,
            () => internalRef.current as HTMLTextAreaElement,
        );

        const updateHeight = useCallback(() => {
            const textareaNode = internalRef.current;
            if (resizable || !textareaNode) return;

            const lineHeight = parseFloat(
                getComputedStyle(textareaNode).lineHeight,
            );
            if (minRows) {
                textareaNode.style.minHeight = `${lineHeight * minRows}px`;
            }
            if (maxRows) {
                textareaNode.style.maxHeight = `${lineHeight * maxRows}px`;
            }

            textareaNode.style.height = "auto";
            textareaNode.style.height = `${textareaNode.scrollHeight}px`;
        }, [minRows, maxRows, resizable]);

        useLayoutEffect(() => {
            updateHeight();
        }, [updateHeight, props.value]);

        useEffect(() => {
            const textareaNode = internalRef.current;
            if (resizable || !textareaNode) return;

            textareaNode.addEventListener("input", updateHeight);
            const resizeObserver = new ResizeObserver(updateHeight);
            resizeObserver.observe(textareaNode);

            return () => {
                textareaNode.removeEventListener("input", updateHeight);
                resizeObserver.disconnect();
            };
        }, [updateHeight, resizable]);

        return (
            <TextareaRoot
                color={color}
                textColor={textColor}
                variant={variant}
                size={size}
                disabled={disabled}
                shape={shape}
                onMouseDown={(event) => {
                    const textareaNode = internalRef.current;
                    if (
                        event.button !== 0 ||
                        event.target !== event.currentTarget ||
                        !textareaNode ||
                        textareaNode.disabled
                    )
                        return;
                    event.preventDefault();
                    textareaNode.focus();
                }}
            >
                <TextareaInput
                    {...props}
                    ref={internalRef}
                    resizable={resizable}
                    size={size}
                    disabled={disabled}
                    rows={minRows}
                    shape={shape}
                />
            </TextareaRoot>
        );
    },
);

Textarea.displayName = "Textarea";

export { Textarea };
