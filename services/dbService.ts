import { Bookmark } from '../types';

const DB_NAME = 'MindMarkDB';
const STORE_NAME = 'bookmarks';
const DB_VERSION = 1;

// Open or create the database
export const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        // Create object store with 'id' as the key
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
};

// Get all bookmarks
export const getAllBookmarks = async (): Promise<Bookmark[]> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const results = request.result as Bookmark[];
      // Sort by newest first
      results.sort((a, b) => b.createdAt - a.createdAt);
      resolve(results);
    };
  });
};

// Add or Update a bookmark
export const saveBookmarkToDB = async (bookmark: Bookmark): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(bookmark);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
};

// Delete a bookmark
export const deleteBookmarkFromDB = async (id: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve();
  });
};

// Migrate data from LocalStorage (one-time use)
export const migrateFromLocalStorage = async (): Promise<boolean> => {
  try {
    const localData = localStorage.getItem('mindmark_data');
    if (!localData) return false;

    const bookmarks: Bookmark[] = JSON.parse(localData);
    if (bookmarks.length === 0) return false;

    const db = await openDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      // Add all local bookmarks to IndexedDB
      bookmarks.forEach(bm => store.put(bm));

      transaction.oncomplete = () => {
        // Clear LocalStorage to free up space and prevent conflicts
        localStorage.removeItem('mindmark_data');
        console.log("Migration successful: Moved bookmarks to IndexedDB");
        resolve(true);
      };

      transaction.onerror = (e) => {
        console.error("Migration failed", e);
        resolve(false);
      };
    });
  } catch (e) {
    console.error("Migration error", e);
    return false;
  }
};
