import { useState } from "react";
import { ImageOff } from "lucide-react";

/** Deterministic picsum image URL from a seed. */
export function picsum(seed: string, w = 1000, h = 700): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}`;
}

/** Cover URL for a trip — samples carry one, AI trips get one from destinations. */
export function tripImageUrl(
  coverImage: string | null | undefined,
  destinations: string[],
  w = 1000,
  h = 700
): string {
  if (coverImage) return coverImage;
  const seed =
    "amble-" +
    (destinations[0] || "wander")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  return picsum(seed, w, h);
}

export function TripImage({
  src,
  alt,
  className = "",
  imgClassName = "",
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const [error, setError] = useState(false);
  if (error) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-dune via-sand to-ember-100 text-clay ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-8 w-8 opacity-50" />
      </div>
    );
  }
  return (
    <div className={`overflow-hidden bg-sand ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setError(true)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
