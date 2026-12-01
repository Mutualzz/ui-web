import type { CSSObject } from "@emotion/react";
import type { Responsive, Size, SizeValue } from "@mutualzz/ui-core";
import {
    clamp,
    resolveResponsiveMerge,
    styled,
    useOnClickOutside,
} from "@mutualzz/ui-core";
import {
    cloneElement,
    forwardRef,
    isValidElement,
    type KeyboardEvent,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { focusableSelector } from "../FocusTrap/FocusTrap";
import { Paper } from "../Paper/Paper";
import { Portal } from "../Portal/Portal";
import { Stack } from "../Stack/Stack";
import {
    getBestPlacement,
    getPopoverPosition,
    resolvePopoverSize,
    resolvePopoverStyles,
} from "./Popover.helpers";
import type { PopoverPlacement, PopoverProps } from "./Popover.types";

const PopoverRoot = styled("div")({
    position: "relative",
    display: "inline-block",
});

const PopoverContent = styled(Paper)<{
    disablePortal?: boolean;
    top?: number;
    left?: number;
    placement?: "top" | "bottom" | "left" | "right";
    size: Responsive<Size | SizeValue | number>;
}>(({
    theme,
    disablePortal,
    top,
    left,
    size,
    color = "neutral",
    textColor = "primary",
    variant = "elevation",
    elevation = 0,
    placement = "bottom",
    surfaceRole = "popover",
}) => {
    const baseStyles: CSSObject = {
        position: disablePortal ? "absolute" : "fixed",
        transition:
            "opacity 0.2s ease, transform 0.2s cubic-bezier(0.4,0,0.2,1)",
        borderRadius: 4,
        zIndex: theme.zIndex.tooltip,
        maxWidth: "calc(100vw - 16px)",
        overflowWrap: "anywhere",
    };

    if (!disablePortal) {
        baseStyles.top = top;
        baseStyles.left = left;
    } else {
        if (placement === "bottom") {
            baseStyles.top = "100%";
            baseStyles.left = "50%";
            baseStyles.marginTop = 10;
            baseStyles.transform = "translateX(-50%)";
        } else if (placement === "top") {
            baseStyles.bottom = "100%";
            baseStyles.left = "50%";
            baseStyles.marginBottom = 10;
            baseStyles.transform = "translateX(-50%)";
        } else if (placement === "left") {
            baseStyles.top = "50%";
            baseStyles.right = "100%";
            baseStyles.marginRight = 10;
            baseStyles.transform = "translateY(-50%)";
        } else {
            baseStyles.top = "50%";
            baseStyles.left = "100%";
            baseStyles.marginLeft = 10;
            baseStyles.transform = "translateY(-50%)";
        }
    }

    return {
        ...baseStyles,
        ...resolveResponsiveMerge(
            theme,
            {
                color,
                textColor,
                elevation,
                variant,
                size,
                surfaceRole,
            },
            ({
                color: c,
                textColor: tc,
                elevation: e,
                size: s,
                variant: v,
                surfaceRole: role,
            }) => ({
                ...resolvePopoverSize(theme, s),
                ...resolvePopoverStyles(theme, c, tc, v, e, role)[v],
            }),
        ),
    };
});

const Popover = forwardRef<HTMLDivElement, PopoverProps>(
    (
        {
            color = "primary",
            variant = "elevation",
            size = "md",
            trigger,
            triggerCss,
            fullWidth = false,
            children,
            isOpen: isOpenProp,
            onOpenChange,
            disablePortal = false,
            closeOnClickOutside = true,
            closeOnInteract = false,
            autoFocus = true,
            placement: placementProp,
            align = "center",
            elevation = 0,
            surfaceRole = "popover",
            ...props
        },
        ref,
    ) => {
        const [visible, setVisible] = useState(false);
        const [position, setPosition] = useState({ top: 0, left: 0 });
        const [measured, setMeasured] = useState(false);
        const [internalPlacement, setInternalPlacement] =
            useState<PopoverPlacement>("bottom");
        const triggerRef = useRef<HTMLDivElement>(null);
        const contentRef = useRef<HTMLDivElement>(null);
        const popoverId = useId();

        const isControlled = isOpenProp !== undefined;
        const isOpen = isControlled ? isOpenProp : visible;
        const placement = internalPlacement;

        const updatePosition = useCallback(() => {
            if (!triggerRef.current || !contentRef.current) return;
            const triggerRect = triggerRef.current.getBoundingClientRect();
            const popoverRect = contentRef.current.getBoundingClientRect();

            if (
                (popoverRect.width === 0 && popoverRect.height === 0) ||
                (triggerRect.width === 0 && triggerRect.height === 0)
            )
                return;

            const scrollTop =
                window.pageYOffset || document.documentElement.scrollTop;
            const scrollLeft =
                window.pageXOffset || document.documentElement.scrollLeft;
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;

            const effectivePlacement =
                placementProp ??
                getBestPlacement(
                    triggerRect,
                    popoverRect,
                    viewportWidth,
                    viewportHeight,
                );
            setInternalPlacement(effectivePlacement);

            const scrollTopForPosition = disablePortal ? scrollTop : 0;
            const scrollLeftForPosition = disablePortal ? scrollLeft : 0;

            const bestPosition = getPopoverPosition(
                effectivePlacement,
                triggerRect,
                popoverRect,
                scrollTopForPosition,
                scrollLeftForPosition,
                align,
            );

            const clampedPosition = {
                top: clamp(
                    bestPosition.top,
                    0,
                    viewportHeight - popoverRect.height,
                ),
                left: clamp(
                    bestPosition.left,
                    0,
                    viewportWidth - popoverRect.width,
                ),
            };

            setPosition(clampedPosition);
            setMeasured(true);
        }, [placementProp, disablePortal, align]);

        useLayoutEffect(() => {
            if (!isOpen) {
                setMeasured(false);
                return;
            }
            requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                    updatePosition();
                }),
            );
        }, [isOpen, updatePosition]);

        useEffect(() => {
            if (!isOpen) return;
            const handleScroll = () => updatePosition();
            const handleResize = () => updatePosition();
            window.addEventListener("scroll", handleScroll, true);
            window.addEventListener("resize", handleResize);
            return () => {
                window.removeEventListener("scroll", handleScroll, true);
                window.removeEventListener("resize", handleResize);
            };
        }, [isOpen, updatePosition]);

        useEffect(() => {
            if (!isOpen || !contentRef.current) return;
            const ro = new ResizeObserver(() => updatePosition());
            ro.observe(contentRef.current);
            return () => ro.disconnect();
        }, [isOpen, updatePosition]);

        const toggleVisibility = () => {
            if (isControlled) onOpenChange?.(!isOpenProp);
            else setVisible((prev) => !prev);
        };

        const closePopover = () => {
            if (isControlled) onOpenChange?.(false);
            else setVisible(false);
        };

        const insidePointerEventRef = useRef<Event | null>(null);

        useOnClickOutside([triggerRef, contentRef], (event) => {
            if (event === insidePointerEventRef.current) return;
            if (!closeOnClickOutside) return;
            closePopover();
        });

        useEffect(() => {
            const contentNode = contentRef.current;
            if (!autoFocus || !isOpen || !measured || !contentNode) return;
            if (!contentNode.contains(document.activeElement)) {
                const autoFocusTarget =
                    contentNode.querySelector<HTMLElement>("[data-autofocus]");
                (autoFocusTarget ?? contentNode).focus();
            }
        }, [autoFocus, isOpen, measured]);

        const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key !== "Escape" || !isOpen) return;
            event.stopPropagation();
            closePopover();
            triggerRef.current
                ?.querySelector<HTMLElement>(focusableSelector)
                ?.focus();
        };

        const handleContentClick = () => {
            if (!closeOnInteract) return;
            closePopover();
        };

        const triggerElement = isValidElement<Record<string, unknown>>(trigger)
            ? cloneElement(trigger, {
                  "aria-haspopup": "dialog",
                  "aria-expanded": isOpen,
                  "aria-controls": isOpen ? popoverId : undefined,
              })
            : trigger;

        const popoverContent = isOpen && (
            <PopoverContent
                {...props}
                ref={contentRef}
                id={popoverId}
                role="dialog"
                tabIndex={-1}
                color={color}
                variant={variant}
                size={size}
                surfaceRole={surfaceRole}
                disablePortal={disablePortal}
                top={position.top}
                elevation={elevation}
                left={position.left}
                placement={placement}
                onClick={handleContentClick}
                onMouseDownCapture={(event) => {
                    insidePointerEventRef.current = event.nativeEvent;
                }}
                css={{
                    visibility: measured ? "visible" : "hidden",
                    outline: "none",
                }}
            >
                {children}
            </PopoverContent>
        );

        return (
            <PopoverRoot
                ref={ref}
                css={[
                    fullWidth && { display: "block", width: "100%" },
                    triggerCss,
                ]}
                onKeyDown={handleKeyDown}
            >
                <Stack ref={triggerRef} onClick={toggleVisibility}>
                    {triggerElement}
                </Stack>

                {!disablePortal ? (
                    <Portal>{popoverContent}</Portal>
                ) : (
                    popoverContent
                )}
            </PopoverRoot>
        );
    },
);

Popover.displayName = "Popover";

export { Popover };
