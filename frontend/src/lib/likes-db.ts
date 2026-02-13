/**
 * Stockage des likes côté client (IndexedDB via idb).
 * Une entrée par utilisateur : clé = userId, valeur = liste d'IDs de photos likées.
 */
import { openDB } from "idb";

const DB_NAME = "talents-gallery-likes";
const STORE_NAME = "likes";
const DB_VERSION = 1;

let dbPromise: ReturnType<typeof openDB> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        database.createObjectStore(STORE_NAME);
      },
    });
  }
  return dbPromise;
}

export async function getLikes(userId: string): Promise<string[]> {
  const db = await getDB();
  const list = (await db.get(STORE_NAME, userId)) as string[] | undefined;
  return list ?? [];
}

export async function toggleLike(userId: string, photoId: string): Promise<void> {
  const db = await getDB();
  const list = await getLikes(userId);
  const index = list.indexOf(photoId);
  const next = index === -1 ? [...list, photoId] : list.filter((id) => id !== photoId);
  await db.put(STORE_NAME, next, userId);
}

export async function isLiked(userId: string, photoId: string): Promise<boolean> {
  const list = await getLikes(userId);
  return list.includes(photoId);
}
