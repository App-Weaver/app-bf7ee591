"use client";

import type { Photo } from "@/lib/db";
import { useObjectUrl } from "./useObjectUrl";

export default function PhotoThumb({
  photo,
  isCover,
  onClick,
}: {
  photo: Photo;
  isCover: boolean;
  onClick: () => void;
}) {
  const url = useObjectUrl(photo.blob);
  return (
    <button className="thumb" onClick={onClick} aria-label={photo.caption || "Open photo"}>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={photo.caption || "Pet photo"} loading="lazy" />
      )}
      {isCover && <span className="badge">Cover</span>}
    </button>
  );
}
