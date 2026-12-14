import { ContainerType, MeasurementUnit } from '../constants/containerTypes';

export interface ProductAttributes {
  brand: string;
  subBrand: string;
  item: string; // Product type (e.g. Hand Wash, Creaming Soda, Dry Ginger Ale)
  flavorOrVariant: string; // Flavor, scent or variant (e.g. Cucumber and Green Tea Scent, Orange)
  additionalWordings: string; // e.g. Refill, No Sugar, Genuine Refreshments
  containerType: ContainerType | string;
  subPackages: string; // e.g. 12 Pack, 4x, 8 Mini Cans
  size: string; // e.g. 750, 300, 200
  measurementUnit: MeasurementUnit | string; // e.g. ml, l, g
  valuePacksDescription: string; // e.g. 3x eco-refill, Special Edition
  exactProductUrl?: string; // Direct URL to the exact matching product page on the web (e.g. https://snackje.com/products/...)
  projectScopeName?: string; // Active Project Scope (e.g. "Kraft Heinz Germany Project Scope")
  scopeCategory?: string; // 1st Column / Scope Group (e.g. "Feinkost & Ketchup (incl Curry Gewürz Ketchup)")
  traxCategory?: string; // 2nd Column / Trax Category (e.g. "Sauces & Condiment")
  clientCategory?: string; // 3rd Column / Client Category (e.g. "Sauces & Ketchup")
  clientSubcategory?: string; // Client Subcategory (e.g. "Aerosols", "Roll on", "Mchuzi Mix")
  smartL1?: string; // 4th Column / Smart L1 (e.g. "Ketchup", "BBQ Sauce")
  smartL1Subcategory?: string; // Smart L1 Subcategory (e.g. "APDO - Spray", "Washing Powder Packets & Bags")
}

export type ProcessingStatus = 'queued' | 'extracting' | 'analyzing' | 'completed' | 'error';

export interface ProcessedProduct {
  id: string;
  sourceFileName: string;
  originalFileType: string; // e.g. 'image/png', 'application/pdf', 'application/zip'
  archiveSource?: string; // If extracted from a zip/pdf, shows archive name
  thumbnailUrl: string; // base64 thumbnail for preview and audit
  attributes: ProductAttributes;
  standardName: string;
  characterCount: number;
  isAlphanumericValid: boolean;
  isContainerValid: boolean;
  isLengthValid: boolean;
  confidenceScore: number; // 0 - 100
  googleSkuUrl?: string;
  exactProductUrl?: string;
  skuSearchQuery?: string;
  projectScopeName?: string;
  scopeCategory?: string;
  traxCategory?: string;
  clientCategory?: string;
  clientSubcategory?: string;
  smartL1?: string;
  smartL1Subcategory?: string;
  notes?: string;
  status: ProcessingStatus;
  errorMessage?: string;
  createdAt: number; // UTC timestamp ms
  updatedAt: number;
}

export interface AppSettings {
  geminiApiKey: string;
  geminiModel: string;
  retentionDays: number; // default 7
  autoProcessOnUpload: boolean;
  strictContainerCheck: boolean;
  activeProjectScopeId?: string; // e.g. 'kraft-heinz-germany'
  googleClientId?: string; // Google OAuth Client ID for Gmail / Google Sign-In
}

export interface AuthUser {
  id: string; // Google subject ID
  name: string;
  email: string;
  picture?: string;
  givenName?: string;
  familyName?: string;
  token?: string;
  loggedInAt: number;
}

export interface ExtractionProgress {
  totalFiles: number;
  extractedFiles: number;
  currentFileName: string;
}

export interface BrandManufacturerInfo {
  id: string;
  brandName: string;
  rawManufacturerName: string;
  standardizedManufacturerName: string;
  clarificationRuleApplied?: string;
  logoUrl?: string;
  logoDownloadPageUrl?: string;
  brandWebsite?: string;
  manufacturerWebsite?: string;
  country?: string;
  industry?: string;
  parentCompany?: string;
  description?: string;
  confidenceScore?: number;
  notes?: string;
  sources?: Array<{ title: string; url: string }>;
  searchQueries?: string[];
  searchedAt: number;
}

