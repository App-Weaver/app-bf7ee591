"use client";

import { useCallback, useEffect, useState } from "react";
import { listPets, newId, savePet, type Pet } from "@/lib/db";
import Modal from "./Modal";
import PetCard from "./PetCard";
import PetDetail from "./PetDetail";
import PetForm from "./PetForm";

export default function PetApp() {
  const [pets, setPets] = useState<Pet[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setPets(await listPets());
      setVersion((v) => v + 1);
    } catch {
      setError("Your browser storage is unavailable. Try a non-private window.");
      setPets([]);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = pets?.find((p) => p.id === selectedId);

  return (
    <main className="container">
      <nav className="topbar">
        <button className="brand" onClick={() => setSelectedId(null)}>
          🐾 Pet Pics
        </button>
        {!selected && (
          <button className="btn primary" onClick={() => setAdding(true)}>
            + Add pet
          </button>
        )}
      </nav>

      {error && <p className="error">{error}</p>}

      {pets === null ? (
        <p className="muted">Loading…</p>
      ) : selected ? (
        <PetDetail
          key={selected.id}
          pet={selected}
          onBack={() => setSelectedId(null)}
          onChanged={refresh}
        />
      ) : pets.length === 0 ? (
        <section className="empty">
          <p className="big-emoji">🐕🐈</p>
          <h1>Your pets, all in one place</h1>
          <p className="muted">Add your first pet, then upload photos of them.</p>
          <button className="btn primary" onClick={() => setAdding(true)}>
            + Add your first pet
          </button>
        </section>
      ) : (
        <section>
          <h1>My pets</h1>
          <div className="pet-grid">
            {pets.map((p) => (
              <PetCard key={p.id} pet={p} version={version} onOpen={() => setSelectedId(p.id)} />
            ))}
          </div>
        </section>
      )}

      {adding && (
        <Modal title="Add a pet" onClose={() => setAdding(false)}>
          <PetForm
            onCancel={() => setAdding(false)}
            onSubmit={async (values) => {
              const pet: Pet = { id: newId(), createdAt: Date.now(), ...values };
              await savePet(pet);
              setAdding(false);
              await refresh();
              setSelectedId(pet.id);
            }}
          />
        </Modal>
      )}

      <footer className="muted footer">
        Pets and photos are stored privately in this browser.
      </footer>
    </main>
  );
}
