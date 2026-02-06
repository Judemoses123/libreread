import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';

const BOOK_DIR = `${FileSystem.documentDirectory}books/`;
const DB_NAME = 'libreread.db';

let _db: SQLite.SQLiteDatabase | null = null;
let _dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Utility to ensure the path is usable for FileSystem.readAsStringAsync.
 * Android native modules often choke on 'file://' prefixes when 
 * resolving internal data paths.
 */
const sanitizeForNative = (path: string) => {
  if (!path) return "";
  return path.replace(/^file:\/\//, '');
};

export const StorageService = {
  /**
   * Initializes DB and handles migrations.
   */
  initDB: async (): Promise<SQLite.SQLiteDatabase> => {
    if (_db) return _db;
    if (_dbPromise) return _dbPromise;

    _dbPromise = (async () => {
      try {
        const instance = await SQLite.openDatabaseAsync(DB_NAME);

        // Core Table Setup
        await instance.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS offline_books (
            id TEXT PRIMARY KEY,
            title TEXT,
            author TEXT,
            localUri TEXT, 
            metadata TEXT,
            progress INTEGER DEFAULT 0,
            last_chapter TEXT,
            downloadedAt TEXT
          );
          CREATE TABLE IF NOT EXISTS app_cache (
            key TEXT PRIMARY KEY,
            value TEXT
          );
        `);

        // Handle Migrations
        await instance.withTransactionAsync(async () => {
          const tableInfo = await instance.getAllAsync<{ name: string }>(`PRAGMA table_info(offline_books);`);
          const columns = tableInfo.map((c) => c.name);
          if (!columns.includes('metadata')) await instance.execAsync(`ALTER TABLE offline_books ADD COLUMN metadata TEXT;`);
          if (!columns.includes('progress')) await instance.execAsync(`ALTER TABLE offline_books ADD COLUMN progress INTEGER DEFAULT 0;`);
          if (!columns.includes('last_chapter')) await instance.execAsync(`ALTER TABLE offline_books ADD COLUMN last_chapter TEXT;`);
        });

        _db = instance;
        return instance;
      } catch (error) {
        _dbPromise = null;
        console.error("StorageService: Init Error", error);
        throw error;
      }
    })();
    return _dbPromise;
  },

  /**
   * Resolves a relative filename to a full document directory path.
   */
  resolvePath: (filename: string) => `${BOOK_DIR}${filename}`,

  /**
   * Fetches a book and verifies it physically exists on the disk.
   * Crucial for fixing java.io.FileNotFoundException.
   */
  getOfflineBook: async (id: string): Promise<any | null> => {
    try {
      const db = await StorageService.initDB();
      const row = await db.getFirstAsync<any>('SELECT * FROM offline_books WHERE id = ?', [String(id)]);

      if (row?.localUri) {
        // Extract just the filename (e.g. '37106.html') to avoid stale directory hashes
        const filename = row.localUri.split('/').pop();
        const fullPath = StorageService.resolvePath(filename!);

        // Verify the file is actually there
        const fileCheck = await FileSystem.getInfoAsync(fullPath);

        if (fileCheck.exists) {
          // Return both the URI and a sanitized version for reading
          return {
            ...row,
            localUri: fullPath,
            nativePath: sanitizeForNative(fullPath)
          };
        } else {
          // Self-heal: If DB says it's offline but file is gone, reset DB state
          await db.runAsync('UPDATE offline_books SET localUri = NULL WHERE id = ?', [String(id)]);
          return { ...row, localUri: null };
        }
      }
      return row;
    } catch (e) {
      console.error("StorageService: GetBook Error", e);
      return null;
    }
  },

  /**
   * Downloads book and stores only the filename to ensure path portability.
   */
  downloadBook: async (book: any, contentUrl: string): Promise<string> => {
    await StorageService.ensureDir();
    const db = await StorageService.initDB();

    const filename = `${book.id}.html`;
    const targetUri = StorageService.resolvePath(filename);

    try {
      const { status, uri } = await FileSystem.downloadAsync(contentUrl, targetUri);

      if (status !== 200) throw new Error(`Download failed: ${status}`);

      // Confirm storage
      const check = await FileSystem.getInfoAsync(uri);
      if (!check.exists) throw new Error("File vanished after download.");

      await db.runAsync(
        `INSERT OR REPLACE INTO offline_books (id, title, author, localUri, metadata, downloadedAt) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          String(book.id),
          String(book.title),
          book.authors?.[0]?.name || "Unknown Author",
          filename, // Store filename only
          JSON.stringify(book),
          new Date().toISOString()
        ]
      );
      return uri;
    } catch (error) {
      // Cleanup partially downloaded file
      const check = await FileSystem.getInfoAsync(targetUri);
      if (check.exists) await FileSystem.deleteAsync(targetUri);
      throw error;
    }
  },

  getAllOfflineBooks: async (): Promise<any[]> => {
    try {
      const db = await StorageService.initDB();
      const rows = await db.getAllAsync<any>('SELECT * FROM offline_books WHERE localUri IS NOT NULL ORDER BY downloadedAt DESC');

      return rows.map(row => ({
        ...row,
        localUri: StorageService.resolvePath(row.localUri.split('/').pop()!)
      }));
    } catch (e) {
      return [];
    }
  },

  deleteOfflineBook: async (bookId: string): Promise<boolean> => {
    try {
      const db = await StorageService.initDB();
      const extensions = ['.txt', '.html'];
      for (const ext of extensions) {
        const path = StorageService.resolvePath(`${bookId}${ext}`);
        const info = await FileSystem.getInfoAsync(path);
        if (info.exists) await FileSystem.deleteAsync(path);
      }
      await db.runAsync('UPDATE offline_books SET localUri = NULL WHERE id = ?', [String(bookId)]);
      return true;
    } catch (e) {
      return false;
    }
  },

  setCache: async (key: string, data: any) => {
    const db = await StorageService.initDB();
    await db.runAsync('INSERT OR REPLACE INTO app_cache (key, value) VALUES (?, ?)', [key, JSON.stringify(data)]);
  },

  getCache: async (key: string) => {
    try {
      const db = await StorageService.initDB();
      const res = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_cache WHERE key = ?', [key]);
      return res ? JSON.parse(res.value) : null;
    } catch (e) {
      return null;
    }
  },

  updateProgress: async (bookId: string, progress: number, chapter: string) => {
    const db = await StorageService.initDB();
    await db.runAsync('UPDATE offline_books SET progress = ?, last_chapter = ? WHERE id = ?', [progress, chapter, String(bookId)]);
  },

  ensureDir: async () => {
    const dir = await FileSystem.getInfoAsync(BOOK_DIR);
    if (!dir.exists) {
      await FileSystem.makeDirectoryAsync(BOOK_DIR, { intermediates: true });
    }
  },
};