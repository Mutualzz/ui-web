import "@testing-library/jest-dom";
import { configure, render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { ThemeProvider } from "./ThemeProvider";

configure({ asyncUtilTimeout: 5000 });

const doNothing = () => undefined;

Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: doNothing,
        removeListener: doNothing,
        addEventListener: doNothing,
        removeEventListener: doNothing,
        dispatchEvent: () => false,
    }),
});

class ResizeObserverStub {
    observe = doNothing;
    unobserve = doNothing;
    disconnect = doNothing;
}

window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return {
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: 100,
        bottom: 40,
        width: 100,
        height: 40,
        toJSON: () => ({}),
    } as DOMRect;
};

const TestProviders = ({ children }: { children: ReactNode }) => (
    <ThemeProvider>{children}</ThemeProvider>
);

export const renderWithTheme = (
    element: ReactElement,
    options?: Omit<RenderOptions, "wrapper">,
) => render(element, { wrapper: TestProviders, ...options });
