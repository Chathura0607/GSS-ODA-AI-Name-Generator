import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { ProcessedProduct, AppSettings, BrandManufacturerInfo } from '../types';
import { ProjectScope, DEFAULT_PROJECT_SCOPES, BEIERSDORF_RU_SCOPE, UNILEVER_KENYA_SCOPE, MONDELEZ_KSA_SCOPE, BDF_CZ_SCOPE, PNG_HU_SCOPE, CBC_DAIRY_IL_SCOPE, BEIERSDORF_PT_SCOPE, PNG_CR_SCOPE, JDE_SPAIN_SCOPE, PNG_PL_SCOPE, BEIERSDORF_BE_SCOPE, PEPSI_DE_SCOPE, PNG_PT_SCOPE, COCA_COLA_ISRAEL_SCOPE, KRAFT_HEINZ_GERMANY_SCOPE, UNILEVER_PT_SCOPE, UNILEVER_IT_SCOPE } from '../constants/projectScopes';

interface GssOdaDB extends DBSchema {
  products: {
    key: string;
    value: ProcessedProduct;
    indexes: {
      'by-created': number;
      'by-status': string;
    };
  };
  brands: {
    key: string;
    value: BrandManufacturerInfo;
    indexes: {
      'by-searched': number;
      'by-brand': string;
    };
  };
  scopes: {
    key: string;
    value: ProjectScope;
  };
  settings: {
    key: string;
    value: any;
  };
}

const DB_NAME = 'gss_oda_db';
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<GssOdaDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<GssOdaDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        // Products store
        if (!db.objectStoreNames.contains('products')) {
          const productStore = db.createObjectStore('products', { keyPath: 'id' });
          productStore.createIndex('by-created', 'createdAt');
          productStore.createIndex('by-status', 'status');
        }
        // Brands store
        if (!db.objectStoreNames.contains('brands')) {
          const brandStore = db.createObjectStore('brands', { keyPath: 'id' });
          brandStore.createIndex('by-searched', 'searchedAt');
          brandStore.createIndex('by-brand', 'brandName');
        }
        // Scopes store
        if (!db.objectStoreNames.contains('scopes')) {
          db.createObjectStore('scopes', { keyPath: 'id' });
        }
        // Settings store
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}


/**
 * Save or update a single product
 */
export async function saveProduct(product: ProcessedProduct): Promise<void> {
  const db = await getDB();
  await db.put('products', product);
}

/**
 * Bulk save or update products
 */
export async function saveProducts(products: ProcessedProduct[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('products', 'readwrite');
  await Promise.all(products.map(p => tx.store.put(p)));
  await tx.done;
}

/**
 * Retrieve all products ordered by creation time descending
 */
export async function getAllProducts(): Promise<ProcessedProduct[]> {
  const db = await getDB();
  const products = await db.getAllFromIndex('products', 'by-created');
  return products.reverse(); // newest first
}

/**
 * Delete a product by ID
 */
export async function deleteProduct(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('products', id);
}

/**
 * Clear all products
 */
export async function clearAllProducts(): Promise<void> {
  const db = await getDB();
  await db.clear('products');
}

/**
 * Save or update brand info
 */
export async function saveBrandInfo(brand: BrandManufacturerInfo): Promise<void> {
  const db = await getDB();
  await db.put('brands', brand);
}

/**
 * Bulk save brand infos
 */
export async function saveBrandInfos(brands: BrandManufacturerInfo[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('brands', 'readwrite');
  await Promise.all(brands.map(b => tx.store.put(b)));
  await tx.done;
}

/**
 * Retrieve all searched brands ordered by search timestamp descending
 */
export async function getAllBrands(): Promise<BrandManufacturerInfo[]> {
  const db = await getDB();
  const brands = await db.getAllFromIndex('brands', 'by-searched');
  return brands.reverse();
}

/**
 * Delete a brand entry
 */
export async function deleteBrand(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('brands', id);
}

/**
 * Clear all brand entries
 */
export async function clearAllBrands(): Promise<void> {
  const db = await getDB();
  await db.clear('brands');
}

/**
 * Project Scopes Management
 */
export async function getAllProjectScopes(): Promise<ProjectScope[]> {
  const db = await getDB();
  const stored = await db.getAll('scopes');
  if (!stored || stored.length === 0) {
    // Seed defaults
    await saveProjectScopes(DEFAULT_PROJECT_SCOPES);
    return DEFAULT_PROJECT_SCOPES;
  }
  
  // Ensure all built-in default scopes are present in DB and enriched
  let updated = [...stored];
  for (const defScope of DEFAULT_PROJECT_SCOPES) {
    const existingIndex = updated.findIndex(s => s.id === defScope.id);
    if (existingIndex === -1) {
      await saveProjectScope(defScope);
      updated.push(defScope);
    } else if (defScope.isDefault) {
      // Refresh default template with latest verified in-scope/out-of-scope metadata & rules
      updated[existingIndex] = {
        ...updated[existingIndex],
        ...defScope,
      };
      await saveProjectScope(updated[existingIndex]);
    }
  }
  return updated;
}

export async function getProjectScopeById(id: string): Promise<ProjectScope | null> {
  const db = await getDB();
  const scope = await db.get('scopes', id);
  if (!scope) {
    const defaultMatch = DEFAULT_PROJECT_SCOPES.find(s => s.id === id);
    if (defaultMatch) return defaultMatch;
  }
  return scope || null;
}

export async function saveProjectScope(scope: ProjectScope): Promise<void> {
  const db = await getDB();
  await db.put('scopes', scope);
}

export async function saveProjectScopes(scopes: ProjectScope[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('scopes', 'readwrite');
  await Promise.all(scopes.map(s => tx.store.put(s)));
  await tx.done;
}

export async function deleteProjectScope(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('scopes', id);
}

export async function resetDefaultProjectScopes(): Promise<ProjectScope[]> {
  const db = await getDB();
  const tx = db.transaction('scopes', 'readwrite');
  await tx.store.clear();
  await Promise.all(DEFAULT_PROJECT_SCOPES.map(s => tx.store.put(s)));
  await tx.done;
  return DEFAULT_PROJECT_SCOPES;
}

/**
 * Purge records older than the retention period (default 7 days).
 * Returns the count of purged items.
 */
export async function purgeOldRecords(retentionDays: number = 7): Promise<number> {
  const db = await getDB();
  const cutoffTime = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  const tx = db.transaction('products', 'readwrite');
  let cursor = await tx.store.index('by-created').openCursor();
  let purgedCount = 0;

  while (cursor) {
    if (cursor.value.createdAt < cutoffTime) {
      await cursor.delete();
      purgedCount++;
    }
    cursor = await cursor.continue();
  }
  await tx.done;
  return purgedCount;
}

/**
 * Save application settings
 */
export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings, 'app_settings');
}

/**
 * Load application settings with fallback defaults
 */
export async function loadSettings(): Promise<AppSettings> {
  const defaultSettings: AppSettings = {
    geminiApiKey: localStorage.getItem('gss_gemini_key') || '',
    geminiModel: 'gemini-3.5-flash',
    retentionDays: 7,
    autoProcessOnUpload: true,
    strictContainerCheck: true,
    activeProjectScopeId: 'kraft-heinz-germany',
  };

  try {
    const db = await getDB();
    const stored = await db.get('settings', 'app_settings');
    if (stored) {
      return { ...defaultSettings, ...stored };
    }
  } catch (err) {
    console.warn('Could not read settings from DB, using defaults', err);
  }
  return defaultSettings;
}

/**
 * Export full backup as JSON
 */
export async function exportBackupJSON(): Promise<string> {
  const products = await getAllProducts();
  const brands = await getAllBrands();
  const scopes = await getAllProjectScopes();
  const settings = await loadSettings();
  const backup = {
    appName: 'GSS ODA Product Name Standardizer',
    version: '1.2.0',
    exportTimestamp: Date.now(),
    exportDateISO: new Date().toISOString(),
    totalRecords: products.length,
    totalBrands: brands.length,
    totalScopes: scopes.length,
    retentionPolicy: `${settings.retentionDays} days`,
    products,
    brands,
    scopes,
  };
  return JSON.stringify(backup, null, 2);
}

/**
 * Import backup JSON
 */
export async function importBackupJSON(jsonContent: string): Promise<number> {
  const data = JSON.parse(jsonContent);
  if (!data || (!Array.isArray(data.products) && !Array.isArray(data.brands) && !Array.isArray(data.scopes))) {
    throw new Error('Invalid backup file format. Expected a valid GSS ODA backup.');
  }

  let count = 0;
  if (Array.isArray(data.products) && data.products.length > 0) {
    const validProducts: ProcessedProduct[] = data.products.map((p: any) => ({
      ...p,
      id: p.id || `imported_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      createdAt: p.createdAt || Date.now(),
      updatedAt: Date.now(),
    }));
    await saveProducts(validProducts);
    count += validProducts.length;
  }

  if (Array.isArray(data.brands) && data.brands.length > 0) {
    const validBrands: BrandManufacturerInfo[] = data.brands.map((b: any) => ({
      ...b,
      id: b.id || `imported_brand_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      searchedAt: b.searchedAt || Date.now(),
    }));
    await saveBrandInfos(validBrands);
    count += validBrands.length;
  }

  if (Array.isArray(data.scopes) && data.scopes.length > 0) {
    await saveProjectScopes(data.scopes);
  }

  return count;
}
