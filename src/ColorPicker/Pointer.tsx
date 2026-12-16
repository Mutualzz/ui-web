import type { FC } from "react";

interface PointerProps {
    color: string;
    left?: string | number;
    top?: string | number;
}

const POINTER_SIZE = 18;

const Pointer: FC<PointerProps> = ({ color, left, top }) => (
    <div
        css={{
            position: "absolute",
            left,
            top,
            width: POINTER_SIZE,
            height: POINTER_SIZE,
            transform: "translate(-50%, -50%)",
            borderRadius: "50%",
            border: "2px solid #fff",
            boxShadow: "0 0 0 1px rgb(0 0 0 / 30%), 0 2px 4px rgb(0 0 0 / 25%)",
            backgroundColor: color,
            pointerEvents: "none",
            zIndex: 1,
        }}
    />
);

Pointer.displayName = "Pointer";

export { Pointer };
