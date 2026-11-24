import {
    ThemeProvider as EmotionThemeProvider,
    type Theme,
} from "@emotion/react";
import { themeToCssVars } from "@mutualzz/ui-core";
import { useMemo, type CSSProperties, type PropsWithChildren } from "react";
import { ThemeContext } from "./ThemeProvider";

interface ScopedThemeProviderProps {
    theme: Theme;
    style?: CSSProperties;
}

export const ScopedThemeProvider = ({
    theme,
    style,
    children,
}: PropsWithChildren<ScopedThemeProviderProps>) => {
    const contextValue = useMemo(
        () => ({
            theme,
            changeTheme: () => {
                return;
            },
            type: theme.type,
        }),
        [theme],
    );

    const scopedStyle = useMemo(
        () => ({ ...(themeToCssVars(theme) as CSSProperties), ...style }),
        [theme, style],
    );

    return (
        <ThemeContext.Provider value={contextValue}>
            <EmotionThemeProvider theme={theme}>
                <div style={scopedStyle}>{children}</div>
            </EmotionThemeProvider>
        </ThemeContext.Provider>
    );
};
