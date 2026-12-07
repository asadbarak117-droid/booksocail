import { openDB, type DBSchema } from 'idb';

interface BookscialLocalDB extends DBSchema {
  'reading-progress': {
    key: string;
    value: { bookId: string; position: number; updatedAt: number };
  };
  'pending-actions': {
    key: string;
    value: { id: string; type: string; payload: unknown; createdAt: number };
  };
}

export const offlineDb = openDB<BookscialLocalDB>('bookscial-local', 1, {
  upgrade(db) {
    db.createObjectStore('reading-progress', { keyPath: 'bookId' });
    db.createObjectStore('pending-actions', { keyPath: 'id' });
  },
});
