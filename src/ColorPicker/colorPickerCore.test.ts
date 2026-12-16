import {
    addRecentColors,
    channelsToHsva,
    clampStopPosition,
    configureRecentColorsStorage,
    createGradientStops,
    getRecentColors,
    gradientStopsToCss,
    hsvaToFieldValues,
    insertGradientStop,
    MAX_GRADIENT_STOPS,
    MAX_RECENT_COLORS,
    parseHexField,
    removeGradientStop,
    type PickerGradientStop,
} from "@mutualzz/ui-core";

const stop = (id: string, position: number, hue = 0): PickerGradientStop => ({
    id,
    position,
    h: hue,
    s: 100,
    v: 100,
    alpha: 1,
});

describe("color fields", () => {
    it("formats hex, rgb and hsl from hsva", () => {
        const values = hsvaToFieldValues({ h: 0, s: 100, v: 100, alpha: 1 });
        expect(values.hex).toBe("FF0000");
        expect(values.rgb).toEqual([255, 0, 0]);
        expect(values.hsl).toEqual([0, 100, 50]);
    });

    it("parses short and long hex with or without #", () => {
        expect(parseHexField("#fff")).toMatchObject({ s: 0, v: 100 });
        expect(parseHexField("00ff00")).toMatchObject({ h: 120, s: 100 });
        expect(parseHexField("#12345")).toBeNull();
        expect(parseHexField("zzzzzz")).toBeNull();
    });

    it("clamps channels and keeps the hue for gray rgb", () => {
        expect(channelsToHsva("rgb", [300, -5, 0])).toMatchObject({
            h: 0,
            s: 100,
            v: 100,
        });
        expect(channelsToHsva("rgb", [128, 128, 128], 200).h).toBe(200);
        expect(channelsToHsva("hsl", [240, 100, 50])).toMatchObject({
            h: 240,
            s: 100,
            v: 100,
        });
    });
});

describe("gradient stops", () => {
    it("reads a css gradient into opaque stops", () => {
        const { angle, stops } = createGradientStops(
            "linear-gradient(45deg, #ff0000 0%, #0000ff 100%)",
        );
        expect(angle).toBe(45);
        expect(stops.map((item) => item.position)).toEqual([0, 100]);
        expect(stops.every((item) => item.alpha === 1)).toBe(true);
    });

    it("writes stops back sorted by position", () => {
        const css = String(
            gradientStopsToCss(90, [stop("b", 100, 240), stop("a", 0, 0)]),
        ).toLowerCase();
        expect(css.indexOf("ff0000")).toBeLessThan(css.indexOf("0000ff"));
    });

    it("keeps a minimum gap between neighbors", () => {
        const stops = [stop("a", 0), stop("b", 50), stop("c", 100)];
        expect(clampStopPosition(stops, "b", 0)).toBe(1);
        expect(clampStopPosition(stops, "b", 120)).toBe(99);
    });

    it("inserts between the anchor and its right neighbour, up to the max", () => {
        const result = insertGradientStop([stop("a", 0), stop("b", 100)], "a");
        expect(result?.stops).toHaveLength(3);
        expect(
            result?.stops.find((item) => item.id === result.addedId)?.position,
        ).toBe(50);

        const full = Array.from({ length: MAX_GRADIENT_STOPS }, (_, i) =>
            stop(String(i), i * 20),
        );
        expect(insertGradientStop(full, "0")).toBeNull();
    });

    it("selects the next stop after removing and keeps at least one", () => {
        const result = removeGradientStop(
            [stop("a", 0), stop("b", 50), stop("c", 100)],
            "b",
        );
        expect(result?.selectedId).toBe("c");
        expect(removeGradientStop([stop("a", 0)], "a")).toBeNull();
    });
});

describe("recent colors", () => {
    it("dedupes, caps and persists", async () => {
        const saved: Record<string, string> = {};
        await configureRecentColorsStorage({
            getItem: (key) => saved[key] ?? null,
            setItem: (key, value) => {
                saved[key] = value;
            },
        });

        addRecentColors(["#ff0000", "#00ff00"]);
        addRecentColors(["#FF0000"]);
        expect(getRecentColors().slice(0, 2)).toEqual(["#FF0000", "#00FF00"]);

        addRecentColors(
            Array.from(
                { length: 20 },
                (_, i) => `#0000${i.toString(16).padStart(2, "0")}`,
            ),
        );
        expect(getRecentColors()).toHaveLength(MAX_RECENT_COLORS);
        expect(JSON.parse(Object.values(saved)[0])).toHaveLength(
            MAX_RECENT_COLORS,
        );
    });
});
