import { useState } from "react";
import './GifCard.css';
import { Link, SquareArrowOutUpRight } from "lucide-react";

interface GifCardProps {
    title: string;
    alt: string;
    imageUrl: string;
    siteUrl: string;
    onLoad?: () => void;
};

export function GifCard({ title, alt, imageUrl, siteUrl, onLoad }: GifCardProps) {
    const [loaded, setLoaded] = useState<boolean>(false);
    const [copied, setCopied] = useState<boolean>(false);
    
    const handleCopyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(imageUrl);
            setCopied(true);

            setTimeout(() => setCopied(false), 2000);
        } catch (error) {
            console.error("Error copying URL:", error);
        }
    };

    const handleViewGif = (): void => {
        window.open(siteUrl, "_blank");
    };

    return (
        <div className="gif-card">
            {!loaded && <div className="gif-card-placeholder" />}
            
            <img 
                src={imageUrl} 
                alt={alt}
                onLoad={() => {
                    setLoaded(true)
                    if (onLoad) onLoad();
                }}
                className={loaded ? "loaded" : "hidden"} 
            />

            {loaded && (
                <div className="gif-overlay">
                    <span className="gif-title">{title}</span>

                    <div className="gif-actions">
                        <button onClick={handleCopyToClipboard}>
                            {copied ? "URL Copied!" : "Copy URL"}
                            <Link size={16} />
                        </button>
                        <button onClick={handleViewGif}>
                            View GIF
                            <SquareArrowOutUpRight size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
