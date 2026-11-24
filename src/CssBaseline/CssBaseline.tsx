import { Global, type CSSObject } from "@emotion/react";
import {
    formatColor,
    resolveWallpaperDimOverlay,
    resolveWallpaperImageFilter,
    resolveWallpaperScrim,
    resolveWallpaperSettings,
} from "@mutualzz/ui-core";
import { useTheme } from "../useTheme";
import { WallpaperMedia } from "../WallpaperMedia/WallpaperMedia";

interface CssBaselineProps {
    adaptiveScrollbar?: boolean;
}

export const CssBaseline = ({ adaptiveScrollbar }: CssBaselineProps) => {
    const { theme } = useTheme();
    const backgroundImageUrl = theme.backgroundImageUrl;
    const dim = backgroundImageUrl ? resolveWallpaperDimOverlay(theme) : null;
    const wallpaperBlur = backgroundImageUrl
        ? resolveWallpaperSettings(theme).blur
        : 0;
    const scrim = backgroundImageUrl ? resolveWallpaperScrim(theme) : null;
    const imageFilter = backgroundImageUrl
        ? resolveWallpaperImageFilter(theme)
        : null;

    const styles: CSSObject = {
        "*, *::before, *::after": {
            boxSizing: "border-box",
        },
        html: {
            width: "100%",
            height: "100%",
            background: theme.colors.background,
        },

        body: {
            margin: 0,
            padding: 0,
            width: "100%",
            height: "100%",
            overflow: "hidden",
            position: "relative",
            isolation: "isolate",

            fontFamily: theme.typography.fontFamily,
            fontSize: theme.typography.levels["body-md"].fontSize,
            lineHeight: theme.typography.levels["body-md"].lineHeight,
            background: "transparent",
            color: theme.typography.colors.primary,
        },

        "#app": {
            position: "relative",
            zIndex: 0,
            height: "100%",
        },

        pre: {
            margin: 0,
            padding: 0,
        },

        "img, video": {
            maxWidth: "100%",
            height: "auto",
            display: "block",
        },

        svg: {
            flexShrink: 0,
        },

        a: {
            textDecoration: "none",
            color: "inherit",
        },

        "button, input, textarea, select": {
            fontFamily: "inherit",
        },
    };

    if (adaptiveScrollbar) {
        styles["@supports not selector(::-webkit-scrollbar)"] = {
            "*": {
                scrollbarWidth: "thin",
                scrollbarColor: `${theme.colors.primary} transparent`,
            },
        };
        styles["::-webkit-scrollbar"] = {
            width: 8,
            height: 8,
        };
        styles["::-webkit-scrollbar-button"] = {
            display: "none",
        };
        styles["::-webkit-scrollbar-thumb"] = {
            background: theme.colors.primary,
            borderRadius: 4,
        };
        styles["::-webkit-scrollbar-track"] = {
            background: "transparent",
        };
        styles["::-webkit-scrollbar-thumb:hover"] = {
            background: formatColor(theme.colors.primary, {
                lighten: 20,
                format: "hexa",
            }),
        };
    }

    const blurMargin = wallpaperBlur * 2;

    return (
        <>
            <Global styles={styles} />
            {backgroundImageUrl && dim && scrim && imageFilter && (
                <>
                    <WallpaperMedia
                        imageUrl={backgroundImageUrl}
                        videoUrl={theme.backgroundVideoUrl}
                        style={{
                            position: "fixed",
                            top: -blurMargin,
                            left: -blurMargin,
                            width: `calc(100vw + ${blurMargin * 2}px)`,
                            height: `calc(100vh + ${blurMargin * 2}px)`,
                            maxWidth: "none",
                            objectFit: "cover",
                            objectPosition: "center",
                            zIndex: -2,
                            pointerEvents: "none",
                            userSelect: "none",
                            filter: imageFilter,
                        }}
                    />
                    <div
                        aria-hidden
                        style={{
                            position: "fixed",
                            inset: 0,
                            zIndex: -1,
                            pointerEvents: "none",
                            backgroundImage: `linear-gradient(${dim}, ${dim}), linear-gradient(${scrim}, ${scrim})`,
                        }}
                    />
                </>
            )}
        </>
    );
};
