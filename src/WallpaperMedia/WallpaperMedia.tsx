import { type CSSProperties, useState } from "react";

export interface WallpaperMediaProps {
    imageUrl: string;
    videoUrl?: string | null;
    style: CSSProperties;
}

export const WallpaperMedia = ({
    imageUrl,
    videoUrl,
    style,
}: WallpaperMediaProps) => {
    const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);

    if (videoUrl && failedVideoUrl !== videoUrl) {
        return (
            <video
                key={videoUrl}
                src={videoUrl}
                autoPlay
                loop
                muted
                playsInline
                disablePictureInPicture
                aria-hidden
                style={style}
                onError={() => setFailedVideoUrl(videoUrl)}
            />
        );
    }

    return (
        <img
            src={imageUrl}
            alt=""
            aria-hidden
            draggable={false}
            style={style}
        />
    );
};
