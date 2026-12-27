import { resolveColor } from "@mutualzz/ui-core";
import { type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { Paper } from "../Paper/Paper";
import { Stack } from "../Stack/Stack";
import { Typography } from "../Typography/Typography";
import { useTheme } from "../useTheme";
import {
    defaultFormatValue,
    labelTickIndexes,
    linePath,
    niceTicks,
    topRoundedBarPath,
} from "./Chart.helpers";
import type { ChartProps } from "./Chart.types";

const PADDING_TOP = 8;
const PADDING_BOTTOM = 24;
const AXIS_GAP = 8;
const LINE_WIDTH = 2;
const MARKER_RADIUS = 4;
const BAR_GAP = 2;
const BAR_RADIUS = 4;
const MAX_X_TICKS = 6;
const TOOLTIP_OFFSET = 12;
const TOOLTIP_WIDTH = 180;
const GRID_OPACITY = 0.25;
const SWATCH_SIZE = 8;

const Chart = ({
    labels,
    series,
    type = "line",
    height = 200,
    ariaLabel,
    formatValue = defaultFormatValue,
    formatLabel = (label) => label,
    formatTick,
}: ChartProps) => {
    const { theme } = useTheme();
    const containerRef = useRef<HTMLDivElement>(null);
    const [width, setWidth] = useState(0);
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const observer = new ResizeObserver((entries) => {
            setWidth(entries[0]?.contentRect.width ?? 0);
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    const colors = series.map((entry, index) =>
        resolveColor(
            entry.color ?? (index === 0 ? "primary" : "neutral"),
            theme,
        ),
    );
    const mutedText = theme.typography.colors.muted;
    const surface = String(theme.colors.surface);
    const ringColor = surface.includes("gradient")
        ? theme.colors.common.white
        : surface;
    const axisFontSize = theme.typography.levels["body-xs"].fontSize;

    const maxValue = Math.max(
        0,
        ...series.flatMap((entry) => entry.values.filter(Number.isFinite)),
    );
    const ticks = useMemo(() => niceTicks(maxValue), [maxValue]);
    const topTick = ticks[ticks.length - 1] || 1;

    const axisWidth = useMemo(() => {
        const longest = Math.max(
            ...ticks.map((tick) => formatValue(tick).length),
        );
        return longest * 7 + AXIS_GAP;
    }, [ticks, formatValue]);

    const plotLeft = axisWidth;
    const plotWidth = Math.max(0, width - plotLeft);
    const plotHeight = Math.max(0, height - PADDING_TOP - PADDING_BOTTOM);
    const pointCount = labels.length;
    const slotWidth = pointCount > 0 ? plotWidth / pointCount : 0;

    const xFor = (index: number) =>
        type === "bar" || pointCount <= 1
            ? plotLeft + slotWidth * index + slotWidth / 2
            : plotLeft + (plotWidth * index) / (pointCount - 1);
    const yFor = (value: number) =>
        PADDING_TOP + plotHeight - (Math.max(0, value) / topTick) * plotHeight;

    const tickFormatter = formatTick ?? formatLabel;
    const xTickIndexes = labelTickIndexes(pointCount, MAX_X_TICKS);

    const handleMove = (event: MouseEvent<SVGRectElement>) => {
        if (pointCount === 0) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const relative = event.clientX - bounds.left;
        const index =
            type === "bar" || pointCount <= 1
                ? Math.floor(relative / slotWidth)
                : Math.round((relative / plotWidth) * (pointCount - 1));
        setHoverIndex(Math.min(pointCount - 1, Math.max(0, index)));
    };

    const barGroupWidth = Math.max(0, slotWidth - BAR_GAP * 2);
    const barWidth =
        series.length > 0
            ? Math.max(
                  1,
                  (barGroupWidth - BAR_GAP * (series.length - 1)) /
                      series.length,
              )
            : 0;

    const hoverX = hoverIndex === null ? 0 : xFor(hoverIndex);
    const tooltipLeft =
        hoverX + TOOLTIP_OFFSET + TOOLTIP_WIDTH > width
            ? Math.max(0, hoverX - TOOLTIP_OFFSET - TOOLTIP_WIDTH)
            : hoverX + TOOLTIP_OFFSET;

    return (
        <Stack direction="column" spacing={1} width="100%">
            {series.length > 1 && (
                <Stack direction="row" spacing={2} flexWrap="wrap">
                    {series.map((entry, index) => (
                        <Stack
                            key={entry.id}
                            direction="row"
                            alignItems="center"
                            spacing={0.75}
                        >
                            <span
                                css={{
                                    width: SWATCH_SIZE,
                                    height: SWATCH_SIZE,
                                    borderRadius: 2,
                                    background: colors[index],
                                }}
                            />
                            <Typography level="body-xs" textColor="secondary">
                                {entry.label}
                            </Typography>
                        </Stack>
                    ))}
                </Stack>
            )}
            <div
                ref={containerRef}
                css={{ position: "relative", width: "100%", height }}
            >
                {width > 0 && (
                    <svg
                        width={width}
                        height={height}
                        role="img"
                        aria-label={ariaLabel}
                    >
                        {ticks.map((tick) => (
                            <g key={tick}>
                                <line
                                    x1={plotLeft}
                                    x2={width}
                                    y1={yFor(tick)}
                                    y2={yFor(tick)}
                                    stroke={mutedText}
                                    strokeOpacity={GRID_OPACITY}
                                    strokeWidth={1}
                                />
                                <text
                                    x={plotLeft - AXIS_GAP}
                                    y={yFor(tick)}
                                    textAnchor="end"
                                    dominantBaseline="middle"
                                    fill={mutedText}
                                    fontSize={axisFontSize}
                                >
                                    {formatValue(tick)}
                                </text>
                            </g>
                        ))}
                        {xTickIndexes.map((index) => (
                            <text
                                key={index}
                                x={xFor(index)}
                                y={height - PADDING_BOTTOM / 2 + 4}
                                textAnchor={
                                    type === "line" && index === 0
                                        ? "start"
                                        : type === "line" &&
                                            index === pointCount - 1
                                          ? "end"
                                          : "middle"
                                }
                                fill={mutedText}
                                fontSize={axisFontSize}
                            >
                                {tickFormatter(labels[index])}
                            </text>
                        ))}
                        {type === "line" && hoverIndex !== null && (
                            <line
                                x1={hoverX}
                                x2={hoverX}
                                y1={PADDING_TOP}
                                y2={PADDING_TOP + plotHeight}
                                stroke={mutedText}
                                strokeWidth={1}
                            />
                        )}
                        {type === "bar" && hoverIndex !== null && (
                            <rect
                                x={plotLeft + slotWidth * hoverIndex}
                                y={PADDING_TOP}
                                width={slotWidth}
                                height={plotHeight}
                                fill={mutedText}
                                fillOpacity={0.12}
                            />
                        )}
                        {series.map((entry, seriesIndex) =>
                            type === "line" ? (
                                <path
                                    key={entry.id}
                                    d={linePath(
                                        entry.values.map((value, index) => ({
                                            x: xFor(index),
                                            y: yFor(value),
                                        })),
                                    )}
                                    fill="none"
                                    stroke={colors[seriesIndex]}
                                    strokeWidth={LINE_WIDTH}
                                    strokeLinejoin="round"
                                    strokeLinecap="round"
                                />
                            ) : (
                                <g key={entry.id}>
                                    {entry.values.map((value, index) => {
                                        const top = yFor(value);
                                        return (
                                            <path
                                                key={index}
                                                d={topRoundedBarPath(
                                                    plotLeft +
                                                        slotWidth * index +
                                                        BAR_GAP +
                                                        seriesIndex *
                                                            (barWidth +
                                                                BAR_GAP),
                                                    top,
                                                    barWidth,
                                                    PADDING_TOP +
                                                        plotHeight -
                                                        top,
                                                    BAR_RADIUS,
                                                )}
                                                fill={colors[seriesIndex]}
                                            />
                                        );
                                    })}
                                </g>
                            ),
                        )}
                        {type === "line" &&
                            hoverIndex !== null &&
                            series.map((entry, seriesIndex) => (
                                <circle
                                    key={entry.id}
                                    cx={hoverX}
                                    cy={yFor(entry.values[hoverIndex] ?? 0)}
                                    r={MARKER_RADIUS}
                                    fill={colors[seriesIndex]}
                                    stroke={ringColor}
                                    strokeWidth={2}
                                />
                            ))}
                        <rect
                            x={plotLeft}
                            y={0}
                            width={plotWidth}
                            height={height}
                            fill="transparent"
                            onMouseMove={handleMove}
                            onMouseLeave={() => setHoverIndex(null)}
                        />
                    </svg>
                )}
                {hoverIndex !== null && (
                    <Paper
                        elevation={3}
                        direction="column"
                        p={1.25}
                        spacing={0.5}
                        borderRadius={8}
                        css={{
                            position: "absolute",
                            top: 0,
                            left: tooltipLeft,
                            width: TOOLTIP_WIDTH,
                            pointerEvents: "none",
                            zIndex: 1,
                        }}
                    >
                        <Typography level="body-xs" textColor="muted">
                            {formatLabel(labels[hoverIndex])}
                        </Typography>
                        {series.map((entry, index) => (
                            <Stack
                                key={entry.id}
                                direction="row"
                                alignItems="center"
                                spacing={0.75}
                            >
                                <span
                                    css={{
                                        width: SWATCH_SIZE,
                                        height: SWATCH_SIZE,
                                        borderRadius: 2,
                                        flexShrink: 0,
                                        background: colors[index],
                                    }}
                                />
                                <Typography
                                    level="body-sm"
                                    textColor="secondary"
                                    flex={1}
                                >
                                    {entry.label}
                                </Typography>
                                <Typography level="body-sm" fontWeight="bold">
                                    {formatValue(entry.values[hoverIndex] ?? 0)}
                                </Typography>
                            </Stack>
                        ))}
                    </Paper>
                )}
            </div>
        </Stack>
    );
};

Chart.displayName = "Chart";

export { Chart };
