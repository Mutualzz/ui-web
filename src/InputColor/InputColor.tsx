import type {
    ColorLike,
    Responsive,
    Size,
    SizeValue,
    Variant,
} from "@mutualzz/ui-core";
import {
    colorLikeToHex,
    createColor,
    extractColors,
    formatColor,
    handleColor,
    isValidColorInput,
    isValidGradient,
    randomColor,
    resolveResponsiveMerge,
    resolveSize,
    resolveTextColorAlias,
    styled,
    useColorInput,
} from "@mutualzz/ui-core";
import {
    type ChangeEvent,
    forwardRef,
    useEffect,
    useMemo,
    useState,
} from "react";
import { Button } from "../Button/Button";
import { ColorPicker } from "../ColorPicker/ColorPicker";
import { IconButton } from "../IconButton/IconButton";
import { InputBase } from "../InputBase/InputBase";
import { InputDecoratorWrapper } from "../InputDecoratorWrapper/InputDecoratorWrapper";
import { InputRoot } from "../InputRoot/InputRoot";
import { Popover } from "../Popover/Popover";
import { useTheme } from "../useTheme";
import {
    resolveColorPickerButtonSize,
    resolveColorPickerButtonStyles,
    toFieldText,
} from "./InputColor.helpers";
import type { InputColorProps } from "./InputColor.types";

const baseIconSize = {
    sm: 12,
    md: 14,
    lg: 16,
};

interface RandomIconProps {
    color: ColorLike;
    size: Responsive<Size | SizeValue | number>;
    variant?: Responsive<Variant>;
}

const RandomIcon = ({ size, variant }: RandomIconProps) => {
    const { theme } = useTheme();

    const { size: resolvedSize } = resolveResponsiveMerge(
        theme,
        { size, variant },
        ({ size: s }) => ({
            size: resolveSize(theme, s, baseIconSize),
        }),
    );

    const resolvedColor = formatColor(theme.typography.colors.primary, {
        format: "hexa",
    });

    return (
        <svg
            fill={resolvedColor}
            height={resolvedSize}
            width={resolvedSize}
            viewBox={`0 0 512 512`}
            style={{ width: resolvedSize, height: resolvedSize }}
            css={{ display: "block" }}
        >
            <g strokeWidth="0"></g>
            <g strokeLinecap="round" strokeLinejoin="round"></g>
            <g>
                <path d="M341.3,28.3v85.3H128c-70.7,0-128,57.3-128,128c0,21.5,5.8,41.4,15.2,59.2L68,263.2c-2.4-6.8-4-13.9-4-21.5 c0-35.4,28.7-64,64-64h213.3V263L512,156.3V135L341.3,28.3z M444,262.8c2.4,6.8,4,13.9,4,21.5c0,35.4-28.6,64-64,64H170.7V263 L0,369.7V391l170.7,106.7v-85.3H384c70.7,0,128-57.3,128-128c0-21.5-5.8-41.4-15.2-59.2L444,262.8z"></path>
            </g>
        </svg>
    );
};

const ColorPickerButton = styled(Button)(
    ({ theme, color = "neutral", variant = "solid", size = "md" }) => ({
        ...resolveResponsiveMerge(
            theme,
            { color, variant, size },
            ({ color: c, variant: v, size: s }) => ({
                ...resolveColorPickerButtonStyles(
                    theme,
                    resolveTextColorAlias(c, theme),
                )[v],
                ...resolveColorPickerButtonSize(theme, s),
            }),
        ),

        padding: 0,
    }),
);

const InputColor = forwardRef<HTMLInputElement, InputColorProps>(
    (
        {
            variant = "outlined",
            size = "md",
            startDecorator,
            endDecorator,
            fullWidth = false,
            disabled = false,
            showColorPicker = true,
            showRandom = false,
            value: colorProp,
            allowGradient = false,
            onChange,
            onChangeResult,
            defaultValue,
            color: colorOverride,
            textColor: textColorOverride,
            error = false,
            className,
            style,
            ...props
        },
        ref,
    ) => {
        const { theme } = useTheme();

        const isControlled = colorProp != null;

        const [internalValue, setInternalValue] = useState<ColorLike>(
            defaultValue ?? randomColor("hex"),
        );

        const currentValue = isControlled ? colorProp : internalValue;

        const {
            inputValue,
            color: validatedColor,
            isInvalid,
            handleChange,
            validate,
            setColorDirectly,
        } = useColorInput(toFieldText(currentValue), 100, "hex", allowGradient);

        useEffect(() => {
            if (!isControlled) return;
            const fieldText = toFieldText(colorProp);
            if (colorLikeToHex(inputValue) === colorLikeToHex(fieldText))
                return;
            setColorDirectly(fieldText);
        }, [colorProp, isControlled]);

        const commitValue = (next: ColorLike) => {
            if (!isControlled) setInternalValue(next);
            if (!isValidGradient(next)) onChangeResult?.(handleColor(next));
            onChange?.(next);
        };

        const handlePickerChange = (next: ColorLike) => {
            setColorDirectly(toFieldText(next));
            commitValue(next);
        };

        const handleOnChange = (event: ChangeEvent<HTMLInputElement>) => {
            const text = event.target.value as ColorLike;
            handleChange(text);

            const trimmed = text.trim() as ColorLike;
            if (allowGradient && isValidGradient(trimmed)) {
                commitValue(trimmed);
                return;
            }
            const hex = colorLikeToHex(trimmed);
            if (hex && isValidColorInput(trimmed)) commitValue(hex);
        };

        const handleRandomColor = () => {
            const next =
                allowGradient && isValidGradient(currentValue)
                    ? randomColor("linear-gradient")
                    : randomColor("hex");
            setColorDirectly(toFieldText(next));
            commitValue(next);
        };

        const colorToShow = useMemo(() => {
            let color = validatedColor;
            try {
                if (isValidGradient(color)) {
                    const extracted = extractColors(color);
                    if (extracted && extracted.length > 0) {
                        color = extracted[0];
                    }
                }
            } catch {
                color = validatedColor;
            }
            return color;
        }, [validatedColor]);

        const formattedTextColor = useMemo(() => {
            if (isInvalid) return theme.colors.danger;
            try {
                const negate = createColor(colorToShow).isDark();
                return formatColor(colorToShow, {
                    format: "hex",
                    negate,
                });
            } catch {
                return formatColor(theme.typography.colors.primary, {
                    format: "hex",
                });
            }
        }, [
            colorToShow,
            isInvalid,
            theme.typography.colors.primary,
            theme.colors.danger,
        ]);

        return (
            <InputRoot
                className={className}
                style={style}
                color={colorOverride ?? (isInvalid ? "danger" : colorToShow)}
                textColor={
                    textColorOverride ??
                    (isInvalid ? theme.colors.danger : formattedTextColor)
                }
                variant={variant}
                size={size}
                fullWidth={fullWidth}
                error={isInvalid || error}
                disabled={disabled}
            >
                <InputDecoratorWrapper position="start">
                    {startDecorator ??
                        (showColorPicker && !isInvalid && (
                            <Popover
                                trigger={
                                    <ColorPickerButton
                                        size={size}
                                        color={colorToShow}
                                        variant={variant}
                                    />
                                }
                                color={colorToShow}
                                size={size}
                                elevation={5}
                                css={{
                                    padding: theme.spacing(2),
                                }}
                            >
                                <ColorPicker
                                    value={currentValue}
                                    onChange={handlePickerChange}
                                    allowGradient={allowGradient}
                                />
                            </Popover>
                        ))}
                </InputDecoratorWrapper>

                <InputBase
                    {...props}
                    type="text"
                    value={inputValue}
                    onChange={handleOnChange}
                    onBlur={validate}
                    size={size}
                    fullWidth={fullWidth}
                    disabled={disabled}
                    ref={ref}
                />

                <InputDecoratorWrapper position="end">
                    {endDecorator ??
                        (showRandom && (
                            <IconButton
                                color={isInvalid ? "danger" : colorToShow}
                                variant="plain"
                                size={size}
                                onClick={handleRandomColor}
                                css={{
                                    padding: 2,
                                }}
                            >
                                <RandomIcon
                                    color={
                                        isInvalid
                                            ? theme.colors.danger
                                            : colorToShow
                                    }
                                    size={size}
                                    variant={variant}
                                />
                            </IconButton>
                        ))}
                </InputDecoratorWrapper>
            </InputRoot>
        );
    },
);

export { InputColor };
