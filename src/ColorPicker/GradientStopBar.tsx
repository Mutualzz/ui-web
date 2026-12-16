import {
    clamp,
    createColor,
    gradientStopsToCss,
    hsvaToHex,
    type PickerGradientStop,
} from "@mutualzz/ui-core";
import {
    type FC,
    type KeyboardEvent,
    type PointerEvent,
    useRef,
    useState,
} from "react";
import { useTheme } from "../useTheme";

const STOP_SIZE = 22;
const BAR_HEIGHT = 28;
const DRAG_THRESHOLD_PX = 3;

interface GradientStopBarProps {
    stops: PickerGradientStop[];
    selectedId: string;
    stopLabel: string;
    onSelect: (id: string) => void;
    onMove: (id: string, position: number) => void;
    onMoveEnd: () => void;
}

export const GradientStopBar: FC<GradientStopBarProps> = ({
    stops,
    selectedId,
    stopLabel,
    onSelect,
    onMove,
    onMoveEnd,
}) => {
    const { theme } = useTheme();
    const trackRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<{
        pointerId: number;
        stopId: string;
        startX: number;
        dragging: boolean;
    } | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);

    const positionFromPointer = (clientX: number) => {
        const rect = trackRef.current?.getBoundingClientRect();
        if (!rect || rect.width <= 0) return null;
        return clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    };

    const handlePointerDown = (event: PointerEvent, stopId: string) => {
        event.preventDefault();
        onSelect(stopId);
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            pointerId: event.pointerId,
            stopId,
            startX: event.clientX,
            dragging: false,
        };
    };

    const handlePointerMove = (event: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;

        if (!drag.dragging) {
            if (Math.abs(event.clientX - drag.startX) < DRAG_THRESHOLD_PX)
                return;
            drag.dragging = true;
            setDraggingId(drag.stopId);
        }

        const position = positionFromPointer(event.clientX);
        if (position != null) onMove(drag.stopId, position);
    };

    const endDrag = (event: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        dragRef.current = null;
        setDraggingId(null);
        if (drag.dragging) onMoveEnd();
    };

    const handleKeyDown = (event: KeyboardEvent, stop: PickerGradientStop) => {
        const step = event.shiftKey ? 10 : 1;
        if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            onMove(stop.id, stop.position - step);
            onMoveEnd();
        } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            onMove(stop.id, stop.position + step);
            onMoveEnd();
        }
    };

    return (
        <div
            css={{
                position: "relative",
                height: BAR_HEIGHT,
                borderRadius: 8,
                background: String(gradientStopsToCss(90, stops)),
                boxShadow: `inset 0 0 0 1px ${createColor(theme.colors.neutral).alpha(0.3).string()}`,
            }}
        >
            <div
                ref={trackRef}
                css={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: STOP_SIZE / 2,
                    right: STOP_SIZE / 2,
                }}
            >
                {stops.map((stop, index) => {
                    const hex = hsvaToHex(stop);
                    const selected = stop.id === selectedId;
                    const outline = createColor(hex).isLight()
                        ? theme.colors.common.black
                        : theme.colors.common.white;

                    return (
                        <div
                            key={stop.id}
                            role="slider"
                            tabIndex={0}
                            aria-label={`${stopLabel} ${index + 1}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(stop.position)}
                            aria-valuetext={`${Math.round(stop.position)}%`}
                            onPointerDown={(event) =>
                                handlePointerDown(event, stop.id)
                            }
                            onPointerMove={handlePointerMove}
                            onPointerUp={endDrag}
                            onPointerCancel={endDrag}
                            onFocus={() => onSelect(stop.id)}
                            onKeyDown={(event) => handleKeyDown(event, stop)}
                            css={{
                                position: "absolute",
                                left: `${stop.position}%`,
                                top: "50%",
                                width: STOP_SIZE,
                                height: STOP_SIZE,
                                transform: `translate(-50%, -50%) scale(${selected ? 1.1 : 1})`,
                                borderRadius: 6,
                                backgroundColor: hex,
                                border: `2px solid ${selected ? outline : "rgb(255 255 255 / 70%)"}`,
                                boxShadow: selected
                                    ? `0 0 0 1px ${createColor(outline).negate().string()}`
                                    : "0 1px 2px rgb(0 0 0 / 30%)",
                                cursor:
                                    draggingId === stop.id
                                        ? "grabbing"
                                        : "grab",
                                zIndex: selected ? 2 : 1,
                                touchAction: "none",
                                transition: "transform 120ms ease",
                                outline: "none",
                                "&:focus-visible": {
                                    boxShadow: `0 0 0 2px ${theme.colors.primary}`,
                                },
                            }}
                        />
                    );
                })}
            </div>
        </div>
    );
};
