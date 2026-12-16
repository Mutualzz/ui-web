import { Hue, Saturation } from "@mutualzz/color-picker";
import {
    addRecentColors,
    clampStopPosition,
    colorLikeToHex,
    configureRecentColorsStorage,
    createGradientStops,
    getThemeSwatches,
    gradientStopsToCss,
    hsvaToHex,
    hueToHex,
    insertGradientStop,
    isValidGradient,
    MAX_GRADIENT_STOPS,
    parseHexField,
    removeGradientStop,
    sortGradientStops,
    useRecentColors,
    type ColorLike,
    type ColorValueFormat,
    type Hex,
    type HsvaColor,
    type PickerGradientStop,
} from "@mutualzz/ui-core";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { PiEyedropperBold, PiPlusBold, PiXBold } from "react-icons/pi";
import { Button } from "../Button/Button";
import { IconButton } from "../IconButton/IconButton";
import { Slider } from "../Slider/Slider";
import { Stack } from "../Stack/Stack";
import { Tooltip } from "../Tooltip/Tooltip";
import { useUiLabels } from "../UiLabels/UiLabels";
import { ColorPickerFields, NumberField } from "./ColorPickerFields";
import type { ColorPickerProps } from "./ColorPicker.types";
import { ColorSwatchRow } from "./ColorSwatchRow";
import { GradientStopBar } from "./GradientStopBar";
import { Pointer } from "./Pointer";
import { useTheme } from "../useTheme";

export const COLOR_PICKER_WIDTH = 260;

type PickerMode = "solid" | "gradient";

interface EyeDropperResult {
    sRGBHex: string;
}

interface EyeDropperInstance {
    open: () => Promise<EyeDropperResult>;
}

type EyeDropperConstructor = new () => EyeDropperInstance;

const getEyeDropper = (): EyeDropperConstructor | null =>
    typeof window !== "undefined" && "EyeDropper" in window
        ? (window as unknown as { EyeDropper: EyeDropperConstructor })
              .EyeDropper
        : null;

let recentStorageConfigured = false;

const ensureRecentColorsStorage = () => {
    if (recentStorageConfigured || typeof window === "undefined") return;
    recentStorageConfigured = true;
    try {
        void configureRecentColorsStorage(window.localStorage);
    } catch {
        return;
    }
};

const isGradientValue = (value?: ColorLike) =>
    typeof value === "string" && isValidGradient(value);

const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(
    ({ value, onChange, allowGradient = false, css, ...props }, ref) => {
        const labels = useUiLabels();
        const { theme } = useTheme();
        const recentColors = useRecentColors();

        const initial = useMemo(() => createGradientStops(value), []);
        const [mode, setMode] = useState<PickerMode>(
            allowGradient && isGradientValue(value) && initial.stops.length > 1
                ? "gradient"
                : "solid",
        );
        const [stops, setStops] = useState<PickerGradientStop[]>(() =>
            allowGradient && isGradientValue(value)
                ? initial.stops
                : initial.stops.slice(0, 1),
        );
        const [angle, setAngle] = useState(initial.angle);
        const [selectedId, setSelectedId] = useState(
            () => initial.stops[0]?.id ?? "",
        );
        const [format, setFormat] = useState<ColorValueFormat>("hex");

        const onChangeRef = useRef(onChange);
        onChangeRef.current = onChange;
        const stopsRef = useRef(stops);
        stopsRef.current = stops;
        const modeRef = useRef(mode);
        modeRef.current = mode;
        const angleRef = useRef(angle);
        angleRef.current = angle;
        const savedGradientRef = useRef<PickerGradientStop[] | null>(null);
        const lastEmittedRef = useRef<ColorLike | undefined>(value);
        const changedRef = useRef(false);
        const emitFrameRef = useRef<number | null>(null);

        const selected =
            stops.find((stop) => stop.id === selectedId) ?? stops[0];

        const buildValue = (
            nextMode: PickerMode,
            nextStops: PickerGradientStop[],
            nextAngle: number,
        ): ColorLike =>
            nextMode === "gradient" && nextStops.length > 1
                ? gradientStopsToCss(nextAngle, nextStops)
                : hsvaToHex(nextStops[0]);

        const flushEmit = () => {
            if (emitFrameRef.current !== null) {
                cancelAnimationFrame(emitFrameRef.current);
                emitFrameRef.current = null;
            }
            const next = buildValue(
                modeRef.current,
                stopsRef.current,
                angleRef.current,
            );
            if (next === lastEmittedRef.current) return;
            lastEmittedRef.current = next;
            changedRef.current = true;
            onChangeRef.current?.(next);
        };

        const scheduleEmit = () => {
            if (emitFrameRef.current !== null) return;
            emitFrameRef.current = requestAnimationFrame(() => {
                emitFrameRef.current = null;
                flushEmit();
            });
        };

        const applyState = (
            next: {
                mode?: PickerMode;
                stops?: PickerGradientStop[];
                angle?: number;
                selectedId?: string;
            },
            immediate = false,
        ) => {
            if (next.mode) {
                modeRef.current = next.mode;
                setMode(next.mode);
            }
            if (next.stops) {
                stopsRef.current = next.stops;
                setStops(next.stops);
            }
            if (next.angle != null) {
                angleRef.current = next.angle;
                setAngle(next.angle);
            }
            if (next.selectedId) setSelectedId(next.selectedId);
            if (immediate) flushEmit();
            else scheduleEmit();
        };

        useEffect(() => {
            ensureRecentColorsStorage();
            return () => {
                if (emitFrameRef.current !== null) flushEmit();
                if (!changedRef.current) return;
                addRecentColors(
                    modeRef.current === "gradient"
                        ? stopsRef.current
                        : stopsRef.current.slice(0, 1),
                );
            };
        }, []);

        useEffect(() => {
            if (value === lastEmittedRef.current) return;
            lastEmittedRef.current = value;
            if (value == null) return;

            const gradient = allowGradient && isGradientValue(value);
            if (
                !gradient &&
                modeRef.current === "solid" &&
                colorLikeToHex(value) === hsvaToHex(stopsRef.current[0])
            )
                return;

            const parsed = createGradientStops(
                value,
                stopsRef.current.map((stop) => stop.id),
            );
            const nextStops = gradient
                ? parsed.stops
                : parsed.stops.slice(0, 1);
            const nextMode: PickerMode =
                gradient && nextStops.length > 1 ? "gradient" : "solid";

            modeRef.current = nextMode;
            stopsRef.current = nextStops;
            angleRef.current = parsed.angle;
            setMode(nextMode);
            setStops(nextStops);
            setAngle(parsed.angle);
            setSelectedId((current) =>
                nextStops.some((stop) => stop.id === current)
                    ? current
                    : (nextStops[0]?.id ?? ""),
            );
        }, [value, allowGradient]);

        const updateSelectedColor = (hsva: HsvaColor, immediate = false) => {
            const target = selected?.id;
            applyState(
                {
                    stops: stopsRef.current.map((stop) =>
                        stop.id === target
                            ? {
                                  ...stop,
                                  h: hsva.h,
                                  s: hsva.s,
                                  v: hsva.v,
                                  alpha: 1,
                              }
                            : stop,
                    ),
                },
                immediate,
            );
        };

        const pickHex = (hex: Hex | string) => {
            const parsed = parseHexField(hex);
            if (parsed) updateSelectedColor(parsed, true);
        };

        const switchMode = (nextMode: PickerMode) => {
            if (nextMode === mode) return;

            if (nextMode === "solid") {
                savedGradientRef.current = stopsRef.current;
                const keep = selected ?? stopsRef.current[0];
                applyState(
                    {
                        mode: "solid",
                        stops: [{ ...keep, position: 0 }],
                        selectedId: keep.id,
                    },
                    true,
                );
                return;
            }

            const current = stopsRef.current[0];
            const saved = savedGradientRef.current;
            if (saved && saved.length > 1) {
                const restored = saved.map((stop) =>
                    stop.id === current.id
                        ? { ...stop, ...current, position: stop.position }
                        : stop,
                );
                applyState(
                    {
                        mode: "gradient",
                        stops: restored,
                        selectedId: current.id,
                    },
                    true,
                );
                return;
            }

            const inserted = insertGradientStop(
                [{ ...current, position: 0 }],
                current.id,
            );
            if (!inserted) return;
            applyState(
                {
                    mode: "gradient",
                    stops: inserted.stops,
                    selectedId: inserted.addedId,
                },
                true,
            );
        };

        const addStop = () => {
            const inserted = insertGradientStop(
                stopsRef.current,
                selected?.id ?? "",
            );
            if (!inserted) return;
            applyState(
                { stops: inserted.stops, selectedId: inserted.addedId },
                true,
            );
        };

        const removeStop = () => {
            if (!selected) return;
            const removed = removeGradientStop(stopsRef.current, selected.id);
            if (!removed) return;
            if (removed.stops.length === 1) {
                savedGradientRef.current = null;
                applyState(
                    {
                        mode: "solid",
                        stops: [{ ...removed.stops[0], position: 0 }],
                        selectedId: removed.selectedId,
                    },
                    true,
                );
                return;
            }
            applyState(
                { stops: removed.stops, selectedId: removed.selectedId },
                true,
            );
        };

        const moveStop = (id: string, position: number) => {
            const current = stopsRef.current;
            const nextPosition = clampStopPosition(current, id, position);
            applyState({
                stops: current.map((stop) =>
                    stop.id === id ? { ...stop, position: nextPosition } : stop,
                ),
            });
        };

        const finishMove = () => {
            applyState({ stops: sortGradientStops(stopsRef.current) }, true);
        };

        const EyeDropper = getEyeDropper();
        const pickFromScreen = async () => {
            if (!EyeDropper) return;
            try {
                const result = await new EyeDropper().open();
                pickHex(result.sRGBHex);
            } catch {
                return;
            }
        };

        const themeSwatches = useMemo(() => getThemeSwatches(theme), [theme]);

        if (!selected) return null;

        const selectedHex = hsvaToHex(selected);
        const isGradient = mode === "gradient" && stops.length > 1;

        return (
            <Stack
                ref={ref}
                direction="column"
                spacing={1.5}
                css={{ width: COLOR_PICKER_WIDTH, ...css }}
                {...props}
            >
                {allowGradient && (
                    <Stack direction="row" spacing={0.75}>
                        {(["solid", "gradient"] as const).map((option) => (
                            <Button
                                key={option}
                                size="sm"
                                expand
                                variant={mode === option ? "solid" : "soft"}
                                color={mode === option ? "primary" : "neutral"}
                                aria-pressed={mode === option}
                                onClick={() => switchMode(option)}
                            >
                                {option === "solid"
                                    ? labels.colorSolid
                                    : labels.colorGradient}
                            </Button>
                        ))}
                    </Stack>
                )}

                {isGradient && (
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Stack direction="column" css={{ flex: 1 }}>
                            <GradientStopBar
                                stops={stops}
                                selectedId={selected.id}
                                stopLabel={labels.colorStop}
                                onSelect={setSelectedId}
                                onMove={moveStop}
                                onMoveEnd={finishMove}
                            />
                        </Stack>
                        <Tooltip content={labels.addColorStop}>
                            <IconButton
                                size="sm"
                                variant="soft"
                                color="primary"
                                aria-label={labels.addColorStop}
                                disabled={stops.length >= MAX_GRADIENT_STOPS}
                                onClick={addStop}
                            >
                                <PiPlusBold />
                            </IconButton>
                        </Tooltip>
                        <Tooltip content={labels.removeColorStop}>
                            <IconButton
                                size="sm"
                                variant="soft"
                                color="danger"
                                aria-label={labels.removeColorStop}
                                onClick={removeStop}
                            >
                                <PiXBold />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                )}

                <Saturation
                    hsva={selected}
                    radius="8px"
                    aria-label={labels.saturation}
                    style={{ aspectRatio: "4 / 3" }}
                    pointer={({ left, top }) => (
                        <Pointer left={left} top={top} color={selectedHex} />
                    )}
                    onChange={(next) => updateSelectedColor(next)}
                    onPointerUp={flushEmit}
                />

                <Stack direction="row" spacing={1} alignItems="center">
                    {EyeDropper && (
                        <Tooltip content={labels.pickFromScreen}>
                            <IconButton
                                size="sm"
                                variant="soft"
                                color="neutral"
                                aria-label={labels.pickFromScreen}
                                onClick={pickFromScreen}
                            >
                                <PiEyedropperBold />
                            </IconButton>
                        </Tooltip>
                    )}
                    <Hue
                        hue={selected.h}
                        height={14}
                        radius="7px"
                        aria-label={labels.hue}
                        css={{ flex: 1 }}
                        pointer={({ left }) => (
                            <Pointer
                                left={left}
                                top="50%"
                                color={hueToHex(selected.h)}
                            />
                        )}
                        onChange={({ h }) =>
                            updateSelectedColor({ ...selected, h })
                        }
                        onPointerUp={flushEmit}
                    />
                </Stack>

                <ColorPickerFields
                    hsva={selected}
                    format={format}
                    formatLabel={labels.changeColorFormat}
                    onFormatChange={setFormat}
                    onChange={(next) => updateSelectedColor(next, true)}
                />

                {isGradient && (
                    <Stack direction="column" spacing={1}>
                        <Stack direction="row" spacing={1}>
                            <NumberField
                                value={selected.position}
                                max={100}
                                label={labels.stopPosition}
                                ariaLabel={labels.stopPosition}
                                onCommit={(next) => {
                                    moveStop(selected.id, next);
                                    finishMove();
                                }}
                            />
                            <NumberField
                                value={angle}
                                max={360}
                                label={labels.gradientAngle}
                                ariaLabel={labels.gradientAngle}
                                onCommit={(next) =>
                                    applyState({ angle: next % 360 }, true)
                                }
                            />
                        </Stack>
                        <Slider
                            min={0}
                            max={360}
                            step={1}
                            value={angle}
                            aria-label={labels.gradientAngle}
                            onChange={(_, next) => {
                                if (Array.isArray(next)) return;
                                applyState({ angle: next });
                            }}
                        />
                    </Stack>
                )}

                <ColorSwatchRow
                    label={labels.themeColors}
                    colors={themeSwatches.map((swatch) => ({
                        key: swatch.key,
                        hex: swatch.hex,
                    }))}
                    selectedHex={selectedHex}
                    onPick={pickHex}
                />

                <ColorSwatchRow
                    label={labels.recentColors}
                    colors={recentColors.map((hex) => ({ key: hex, hex }))}
                    selectedHex={selectedHex}
                    onPick={pickHex}
                />
            </Stack>
        );
    },
);

ColorPicker.displayName = "ColorPicker";

export { ColorPicker };
