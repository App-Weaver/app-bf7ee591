"use client";

import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from "react";
import {
  addPhotos,
  deletePet,
  deletePhoto,
  listPhotos,
  newId,
  resizeImage,
  savePet,
  type Pet,
  type Photo,
} from "@/lib/db";
import Modal from "./Modal";
import PetForm from "./PetForm";
import PhotoThumb from "./PhotoThumb";
import { SPECIES_EMOJI } from "./PetCard";
import { useObjectUrl } from "./useObjectUrl";

function age(birthday?: string): string | null {
  if (!birthday) return null;
  const b = new Date(birthday);
  if (isNaN(b.getTime())) return null;
  const now = new Date();
  let months = (now.getFullYear() - b.getFullYear()) * 12 + now.getMonth() - b.getMonth();
  if (now.getDate() < b.getDate()) months--;
  if (months < 0) return null;
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} old`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} old`;
}

type Props = {
  pet: Pet;
  onBack: () => void;
  onChanged: () => void;
};

export default function PetDetail({ pet, onBack, onChanged }: Props) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState(false);
  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    setPhotos(await listPhotos(pet.id));
  }, [pet.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function upload(files: FileList | File[]) {
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      setError("Please choose image files.");
      return;
    }
    setError(null);
    setUploading(images.length);
    try {
      const now = Date.now();
      const newPhotos: Photo[] = [];
      for (let i = 0; i < images.length; i++) {
        newPhotos.push({
          id: newId(),
          petId: pet.id,
          blob: await resizeImage(images[i]),
          caption: images[i].name.replace(/\.[^.]+$/, ""),
          createdAt: now + i,
        });
      }
      await addPhotos(newPhotos);
      if (!pet.coverPhotoId) {
        await savePet({ ...pet, coverPhotoId: newPhotos[0].id });
      }
      await refresh();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Storage may be full.");
    } finally {
      setUploading(0);
    }
  }

  function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.files?.length) upload(e.target.files);
    e.target.value = "";
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
  }

  async function removePhoto(photo: Photo) {
    if (!confirm("Delete this photo?")) return;
    await deletePhoto(photo.id);
    if (pet.coverPhotoId === photo.id) {
      const next = photos.find((p) => p.id !== photo.id);
      await savePet({ ...pet, coverPhotoId: next?.id });
    }
    const remaining = photos.length - 1;
    setViewIndex((i) => (i === null || remaining === 0 ? null : Math.min(i, remaining - 1)));
    await refresh();
    onChanged();
  }

  async function setCover(photo: Photo) {
    await savePet({ ...pet, coverPhotoId: photo.id });
    onChanged();
  }

  async function removePet() {
    if (!confirm(`Delete ${pet.name} and all ${photos.length} photo(s)? This cannot be undone.`))
      return;
    await deletePet(pet.id);
    onChanged();
    onBack();
  }

  const ageText = age(pet.birthday);
  const viewing = viewIndex !== null ? photos[viewIndex] : undefined;

  return (
    <div
      className={`detail ${dragging ? "dragging" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <button className="btn ghost back" onClick={onBack}>
        ← All pets
      </button>

      <header className="detail-head">
        <div className="detail-title">
          <span className="big-emoji">{SPECIES_EMOJI[pet.species] ?? "🐾"}</span>
          <div>
            <h1>{pet.name}</h1>
            <p className="muted">
              {pet.species}
              {ageText && ` · ${ageText}`}
              {` · ${photos.length} photo${photos.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>
        <div className="row">
          <button className="btn ghost" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button className="btn danger" onClick={removePet}>
            Delete
          </button>
          <button
            className="btn primary"
            onClick={() => fileInput.current?.click()}
            disabled={uploading > 0}
          >
            {uploading > 0 ? `Uploading ${uploading}…` : "Upload photos"}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={onFileChange}
            data-testid="photo-input"
          />
        </div>
      </header>

      {pet.notes && <p className="notes">{pet.notes}</p>}
      {error && <p className="error">{error}</p>}

      {photos.length === 0 ? (
        <div className="dropzone" onClick={() => fileInput.current?.click()}>
          <p className="big-emoji">📷</p>
          <p>
            <strong>No photos of {pet.name} yet.</strong>
          </p>
          <p className="muted">Click to choose photos, or drag and drop them here.</p>
        </div>
      ) : (
        <>
          <p className="muted hint">Tip: drag and drop images anywhere on this page to upload.</p>
          <div className="gallery">
            {photos.map((p, i) => (
              <PhotoThumb
                key={p.id}
                photo={p}
                isCover={pet.coverPhotoId === p.id}
                onClick={() => setViewIndex(i)}
              />
            ))}
          </div>
        </>
      )}

      {editing && (
        <Modal title={`Edit ${pet.name}`} onClose={() => setEditing(false)}>
          <PetForm
            initial={pet}
            onCancel={() => setEditing(false)}
            onSubmit={async (values) => {
              await savePet({ ...pet, ...values });
              setEditing(false);
              onChanged();
            }}
          />
        </Modal>
      )}

      {viewing && viewIndex !== null && (
        <Lightbox
          photo={viewing}
          index={viewIndex}
          total={photos.length}
          isCover={pet.coverPhotoId === viewing.id}
          onClose={() => setViewIndex(null)}
          onPrev={() => setViewIndex((viewIndex - 1 + photos.length) % photos.length)}
          onNext={() => setViewIndex((viewIndex + 1) % photos.length)}
          onDelete={() => removePhoto(viewing)}
          onSetCover={() => setCover(viewing)}
        />
      )}
    </div>
  );
}

function Lightbox(props: {
  photo: Photo;
  index: number;
  total: number;
  isCover: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDelete: () => void;
  onSetCover: () => void;
}) {
  const { photo, index, total, isCover, onClose, onPrev, onNext, onDelete, onSetCover } = props;
  const url = useObjectUrl(photo.blob);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "ArrowRight") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPrev, onNext]);

  return (
    <Modal onClose={onClose} wide>
      <div className="lightbox">
        <div className="lightbox-img">
          {total > 1 && (
            <button className="nav prev" onClick={onPrev} aria-label="Previous photo">
              ‹
            </button>
          )}
          {url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={photo.caption || "Pet photo"} />
          )}
          {total > 1 && (
            <button className="nav next" onClick={onNext} aria-label="Next photo">
              ›
            </button>
          )}
        </div>
        <div className="row between">
          <span className="muted">
            {index + 1} / {total} · {new Date(photo.createdAt).toLocaleDateString()}
          </span>
          <div className="row">
            <button className="btn ghost" onClick={onSetCover} disabled={isCover}>
              {isCover ? "Cover photo" : "Set as cover"}
            </button>
            {url && (
              <a className="btn ghost" href={url} download={`${photo.caption || "photo"}.jpg`}>
                Download
              </a>
            )}
            <button className="btn danger" onClick={onDelete}>
              Delete
            </button>
            <button className="btn primary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
