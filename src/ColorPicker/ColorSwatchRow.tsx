import { createColor, type Hex } from "@mutualzz/ui-core";
import type { FC } from "react";
import { Stack } from "../Stack/Stack";
import { Tooltip } from "../Tooltip/Tooltip";
import { Typography } from "../Typography/Typography";
import { useTheme } from "../useTheme";

const SWATCH_SIZE = 20;
const LABEL_WIDTH = 52;

interface ColorSwatchRowProps {
    label: string;
    colors: { key: string; hex: Hex; name?: string }[];
    selectedHex: Hex;
    onPick: (hex: Hex) => void;
}

export const ColorSwatchRow: FC<ColorSwatchRowProps> = ({
    label,
    colors,
    selectedHex,
    onPick,
}) => {
    const { theme } = useTheme();
    if (colors.length === 0) return null;

    return (
        <Stack direction="row" spacing={1} alignItems="flex-start">
            <Typography
                level="label-sm"
                textColor="muted"
                css={{
                    width: LABEL_WIDTH,
                    flexShrink: 0,
                    lineHeight: `${SWATCH_SIZE}px`,
                }}
            >
                {label}
            </Typography>
            <Stack direction="row" spacing={0.75} flexWrap="wrap">
                {colors.map((color) => {
                    const selected =
                        color.hex.toLowerCase() === selectedHex.toLowerCase();
                    return (
                        <Tooltip
                            key={color.key}
                            content={color.name ?? color.hex}
                            placement="top"
                        >
                            <button
                                type="button"
                                aria-label={color.name ?? color.hex}
                                aria-pressed={selected}
                                onClick={() => onPick(color.hex)}
                                css={{
                                    width: SWATCH_SIZE,
                                    height: SWATCH_SIZE,
                                    padding: 0,
                                    borderRadius: "50%",
                                    backgroundColor: color.hex,
                                    border: `1px solid ${createColor(theme.colors.neutral).alpha(0.35).string()}`,
                                    boxShadow: selected
                                        ? `0 0 0 2px ${theme.colors.background}, 0 0 0 4px ${theme.colors.primary}`
                                        : "none",
                                    cursor: "pointer",
                                    transition: "transform 120ms ease",
                                    "&:hover": { transform: "scale(1.12)" },
                                    "&:focus-visible": {
                                        outline: `2px solid ${theme.colors.primary}`,
                                        outlineOffset: 2,
                                    },
                                }}
                            />
                        </Tooltip>
                    );
                })}
            </Stack>
        </Stack>
    );
};
