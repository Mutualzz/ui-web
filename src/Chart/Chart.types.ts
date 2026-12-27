import type { Color, ColorLike } from "@mutualzz/ui-core";

export type ChartType = "line" | "bar";

export interface ChartSeries {
    id: string;
    label: string;
    values: number[];
    color?: Color | ColorLike;
}

export interface ChartProps {
    labels: string[];
    series: ChartSeries[];
    type?: ChartType;
    height?: number;
    ariaLabel: string;
    formatValue?: (value: number) => string;
    formatLabel?: (label: string) => string;
    formatTick?: (label: string) => string;
}
