const NICE_STEPS = [1, 2, 2.5, 5, 10];

export const niceTicks = (maxValue: number, tickCount = 4) => {
    if (!Number.isFinite(maxValue) || maxValue <= 0) return [0, 1];
    const rawStep = maxValue / tickCount;
    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const step =
        (NICE_STEPS.find((nice) => nice * magnitude >= rawStep) ?? 10) *
        magnitude;
    const ticks: number[] = [];
    for (let tick = 0; tick <= maxValue + step / 2; tick += step)
        ticks.push(Number(tick.toFixed(10)));
    if (ticks[ticks.length - 1] < maxValue)
        ticks.push(Number((ticks[ticks.length - 1] + step).toFixed(10)));
    return ticks;
};

export const labelTickIndexes = (count: number, maxTicks: number) => {
    if (count <= 0) return [];
    if (count <= maxTicks)
        return Array.from({ length: count }, (_slot, i) => i);
    const step = (count - 1) / (maxTicks - 1);
    return Array.from({ length: maxTicks }, (_slot, i) => Math.round(i * step));
};

export const linePath = (points: { x: number; y: number }[]) =>
    points
        .map(
            (point, i) =>
                `${i === 0 ? "M" : "L"}${point.x.toFixed(2)},${point.y.toFixed(2)}`,
        )
        .join(" ");

export const topRoundedBarPath = (
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
) => {
    if (height <= 0 || width <= 0) return "";
    const corner = Math.min(radius, width / 2, height);
    const bottom = y + height;
    return [
        `M${x},${bottom}`,
        `L${x},${y + corner}`,
        `Q${x},${y} ${x + corner},${y}`,
        `L${x + width - corner},${y}`,
        `Q${x + width},${y} ${x + width},${y + corner}`,
        `L${x + width},${bottom}`,
        "Z",
    ].join(" ");
};

export const defaultFormatValue = (value: number) =>
    new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(
        value,
    );
