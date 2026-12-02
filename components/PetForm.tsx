"use client";

import { FormEvent, useState } from "react";
import type { Pet } from "@/lib/db";

const SPECIES = ["Dog", "Cat", "Bird", "Rabbit", "Fish", "Reptile", "Hamster", "Other"];

type Props = {
  initial?: Pet;
  onSubmit: (values: Pick<Pet, "name" | "species" | "birthday" | "notes">) => void;
  onCancel: () => void;
};

export default function PetForm({ initial, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [species, setSpecies] = useState(initial?.species ?? "Dog");
  const [birthday, setBirthday] = useState(initial?.birthday ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      species,
      birthday: birthday || undefined,
      notes: notes.trim() || undefined,
    });
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label>
        Name
        <input
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Biscuit"
          maxLength={60}
        />
      </label>
      <label>
        Species
        <select value={species} onChange={(e) => setSpecies(e.target.value)}>
          {SPECIES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Birthday <span className="muted">(optional)</span>
        <input type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} />
      </label>
      <label>
        Notes <span className="muted">(optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Favorite toy, quirks, vet info..."
          maxLength={500}
        />
      </label>
      <div className="row end">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn primary">
          {initial ? "Save changes" : "Add pet"}
        </button>
      </div>
    </form>
  );
}
