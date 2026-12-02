export type Pet = {
  id: string;
  name: string;
  species: string;
  birthday?: string;
  notes?: string;
  coverPhotoId?: string;
  createdAt: number;
};

export type Photo = {
  id: string;
  petId: string;
  blob: Blob;
  caption?: string;
  createdAt: number;
};

const DB_NAME = "pet-gallery";
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("pets")) {
        db.createObjectStore("pets", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("photos")) {
        const store = db.createObjectStore("photos", { keyPath: "id" });
        store.createIndex("petId", "petId");
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function listPets(): Promise<Pet[]> {
  const db = await openDb();
  const pets = await promisify(
    db.transaction("pets").objectStore("pets").getAll() as IDBRequest<Pet[]>,
  );
  return pets.sort((a, b) => a.createdAt - b.createdAt);
}

export async function savePet(pet: Pet): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("pets", "readwrite");
  tx.objectStore("pets").put(pet);
  await txDone(tx);
}

export async function deletePet(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(["pets", "photos"], "readwrite");
  tx.objectStore("pets").delete(id);
  const photos = tx.objectStore("photos");
  const keys = await promisify(photos.index("petId").getAllKeys(id));
  keys.forEach((k) => photos.delete(k));
  await txDone(tx);
}

export async function listPhotos(petId: string): Promise<Photo[]> {
  const db = await openDb();
  const photos = await promisify(
    db
      .transaction("photos")
      .objectStore("photos")
      .index("petId")
      .getAll(petId) as IDBRequest<Photo[]>,
  );
  return photos.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getPhoto(id: string): Promise<Photo | undefined> {
  const db = await openDb();
  return promisify(
    db.transaction("photos").objectStore("photos").get(id) as IDBRequest<
      Photo | undefined
    >,
  );
}

export async function countPhotos(petId: string): Promise<number> {
  const db = await openDb();
  return promisify(
    db.transaction("photos").objectStore("photos").index("petId").count(petId),
  );
}

export async function addPhotos(photos: Photo[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("photos", "readwrite");
  const store = tx.objectStore("photos");
  photos.forEach((p) => store.put(p));
  await txDone(tx);
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("photos", "readwrite");
  tx.objectStore("photos").delete(id);
  await txDone(tx);
}

export async function resizeImage(file: File, maxSize = 1600): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1_500_000) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88),
    );
    return blob ?? file;
  } catch {
    return file;
  }
}
