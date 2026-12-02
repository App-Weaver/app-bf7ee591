"use client";

import { useEffect, useState } from "react";
import { countPhotos, getPhoto, listPhotos, type Pet } from "@/lib/db";
import { useObjectUrl } from "./useObjectUrl";

export const SPECIES_EMOJI: Record<string, string> = {
  Dog: "🐶",
  Cat: "🐱",
  Bird: "🐦",
  Rabbit: "🐰",
  Fish: "🐟",
  Reptile: "🦎",
  Hamster: "🐹",
  Other: "🐾",
};

export default function PetCard({
  pet,
  version,
  onOpen,
}: {
  pet: Pet;
  version: number;
  onOpen: () => void;
}) {
  const [cover, setCover] = useState<Blob | null>(null);
  const [count, setCount] = useState(0);
  const url = useObjectUrl(cover);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const c = await countPhotos(pet.id);
      let photo = pet.coverPhotoId ? await getPhoto(pet.coverPhotoId) : undefined;
      if (!photo && c > 0) photo = (await listPhotos(pet.id))[0];
      if (!cancelled) {
        setCount(c);
        setCover(photo?.blob ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pet.id, pet.coverPhotoId, version]);

  return (
    <button className="pet-card" onClick={onOpen}>
      <div className="pet-cover">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={pet.name} />
        ) : (
          <span className="pet-emoji">{SPECIES_EMOJI[pet.species] ?? "🐾"}</span>
        )}
      </div>
      <div className="pet-info">
        <strong>{pet.name}</strong>
        <span className="muted">
          {pet.species} · {count} photo{count === 1 ? "" : "s"}
        </span>
      </div>
    </button>
  );
}
