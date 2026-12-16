import {
    channelsToHsva,
    colorChannelMax,
    COLOR_VALUE_FORMATS,
    hsvaToFieldValues,
    parseHexField,
    type ColorValueFormat,
    type HsvaColor,
} from "@mutualzz/ui-core";
import {
    type ChangeEvent,
    type FC,
    type KeyboardEvent,
    type ReactNode,
    useEffect,
    useState,
} from "react";
import { Button } from "../Button/Button";
import { Input } from "../Input/Input";
import { Stack } from "../Stack/Stack";
import { Tooltip } from "../Tooltip/Tooltip";
import { Typography } from "../Typography/Typography";

const CHANNEL_LABELS: Record<
    Exclude<ColorValueFormat, "hex">,
    [string, string, string]
> = {
    rgb: ["R", "G", "B"],
    hsl: ["H", "S", "L"],
};

interface TextFieldProps {
    value: string;
    label: ReactNode;
    ariaLabel: string;
    parse: (text: string) => boolean;
    inputMode?: "numeric" | "text";
    maxLength?: number;
}

const CommitField: FC<TextFieldProps> = ({
    value,
    label,
    ariaLabel,
    parse,
    inputMode = "text",
    maxLength,
}) => {
    const [text, setText] = useState(value);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        if (!focused) setText(value);
    }, [value, focused]);

    return (
        <Input
            size="sm"
            fullWidth
            value={text}
            inputMode={inputMode}
            maxLength={maxLength}
            aria-label={ariaLabel}
            startDecorator={
                <Typography level="body-xs" textColor="muted">
                    {label}
                </Typography>
            }
            onFocus={() => setFocused(true)}
            onBlur={() => {
                setFocused(false);
                setText(value);
            }}
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                const next = event.target.value;
                setText(next);
                parse(next);
            }}
            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                if (event.key === "Enter") event.currentTarget.blur();
            }}
        />
    );
};

interface NumberFieldProps {
    value: number;
    max: number;
    label: ReactNode;
    ariaLabel: string;
    onCommit: (value: number) => void;
}

export const NumberField: FC<NumberFieldProps> = ({
    value,
    max,
    label,
    ariaLabel,
    onCommit,
}) => (
    <CommitField
        value={String(Math.round(value))}
        label={label}
        ariaLabel={ariaLabel}
        inputMode="numeric"
        maxLength={String(max).length}
        parse={(text) => {
            if (!/^\d+$/.test(text)) return false;
            onCommit(Math.min(max, Number(text)));
            return true;
        }}
    />
);

const FORMAT_BUTTON_WIDTH = 52;

interface ColorPickerFieldsProps {
    hsva: HsvaColor;
    format: ColorValueFormat;
    formatLabel: string;
    onFormatChange: (format: ColorValueFormat) => void;
    onChange: (hsva: HsvaColor) => void;
}

export const ColorPickerFields: FC<ColorPickerFieldsProps> = ({
    hsva,
    format,
    formatLabel,
    onFormatChange,
    onChange,
}) => {
    const values = hsvaToFieldValues(hsva);

    return (
        <Stack direction="row" spacing={1} alignItems="center">
            <Tooltip content={formatLabel}>
                <Button
                    size="sm"
                    variant="soft"
                    color="neutral"
                    aria-label={`${formatLabel}: ${format.toUpperCase()}`}
                    onClick={() =>
                        onFormatChange(
                            COLOR_VALUE_FORMATS[
                                (COLOR_VALUE_FORMATS.indexOf(format) + 1) %
                                    COLOR_VALUE_FORMATS.length
                            ],
                        )
                    }
                    css={{ minWidth: FORMAT_BUTTON_WIDTH, flexShrink: 0 }}
                >
                    {format.toUpperCase()}
                </Button>
            </Tooltip>

            {format === "hex" ? (
                <CommitField
                    value={values.hex}
                    label="#"
                    ariaLabel="Hex"
                    maxLength={7}
                    parse={(text) => {
                        const parsed = parseHexField(text);
                        if (!parsed) return false;
                        onChange({
                            ...parsed,
                            h: parsed.s === 0 ? hsva.h : parsed.h,
                        });
                        return true;
                    }}
                />
            ) : (
                <Stack
                    direction="row"
                    spacing={1}
                    css={{ flex: 1, minWidth: 0 }}
                >
                    {CHANNEL_LABELS[format].map((label, index) => {
                        const channel = index as 0 | 1 | 2;
                        return (
                            <NumberField
                                key={`${format}-${label}`}
                                value={values[format][channel]}
                                max={colorChannelMax(format, channel)}
                                label={label}
                                ariaLabel={label}
                                onCommit={(next) => {
                                    const channels = [...values[format]] as [
                                        number,
                                        number,
                                        number,
                                    ];
                                    channels[channel] = next;
                                    onChange(
                                        channelsToHsva(
                                            format,
                                            channels,
                                            hsva.h,
                                        ),
                                    );
                                }}
                            />
                        );
                    })}
                </Stack>
            )}
        </Stack>
    );
};
