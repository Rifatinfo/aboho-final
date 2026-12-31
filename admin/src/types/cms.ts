// Shapes returned by the CMS API (abaha-server /api/v1/cms).

export type ContentType =
  | "ARTICLE"
  | "VIDEO"
  | "PHOTO_STORY"
  | "PHOTO_CARD"
  | "PHOTO_COMMENT"
  | "OPINION"
  | "VIDEO_OPINION"
  | "FACT_CHECK"
  | "INVESTIGATION"
  | "MEDIA_WATCH"
  | "ANALYSIS"
  | "CASE_STUDY"
  | "INVESTIGATIVE_REPORT"
  | "CHAPTER"
  | "BANNER";

export type ContentStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
export type RouteKind = "ROOT" | "TAB" | "TOPIC";
export type SectionSource = "MANUAL" | "HYBRID" | "AUTO";
export type SectionSort = "LATEST" | "POPULAR";

export interface MediaRef {
  id: string;
  url: string;
  alt: string | null;
  caption: string | null;
  width: number | null;
  height: number | null;
}

export interface MediaItem extends MediaRef {
  category: "USER" | "BANNER" | "PRODUCT" | "GENERAL";
  path: string;
  title: string | null;
  folder: string | null;
  originalName: string;
  mimeType: string;
  size: number;
  sourceUrl: string | null;
  uploadedBy: { id: string; name: string } | null;
  usageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface MediaUsage {
  kind: string;
  id: string;
  label: string;
  field: string;
}

/** An uploaded audio file as kept in a content item's `data` (url is added by the API on read). */
export interface AudioValue {
  path: string;
  url?: string;
  mimeType: string;
  size: number;
  originalName: string;
  duration?: number;
  title?: string;
}

/** An article's own animation package (uploaded files), switched on or off. */
export interface InteractiveValue {
  packageId: string;
  enabled: boolean;
  name: string;
  entry: string;
  files: number;
  size: number;
  uploadedAt: string;
}

// ─── Content types registry ──────────────────────────────────────────────────

export type FieldKind =
  | "text"
  | "textarea"
  | "number"
  | "boolean"
  | "select"
  | "date"
  | "color"
  | "url"
  | "image"
  | "audio"
  | "stringList"
  | "objectList";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: FieldOption[];
  dependsOn?: string;
  optionsByParent?: Record<string, FieldOption[]>;
  itemFields?: FieldDef[];
  max?: number;
  defaultValue?: string | number | boolean;
}

type Mode = "required" | "optional" | "none";

export interface ContentTypeDef {
  type: ContentType;
  label: string;
  labelBn: string;
  description: string;
  icon: string;
  detailPath: string | null;
  group: string;
  subtype: { label: string; required: boolean; options: FieldOption[] } | null;
  core: {
    titleLabel: string;
    subtitle: { label: string; help?: string } | null;
    excerpt: { label: string; required: boolean; help?: string } | null;
    description: { label: string; required: boolean; help?: string } | null;
    body: { label: string; required: boolean } | null;
    author: "profile" | "profile-required" | "text" | "either" | "none";
    category: "required" | "optional";
    featuredImage: Mode;
    featuredImageLabel: string;
    thumbnail: boolean;
    gallery: { label: string; help?: string } | null;
    video: Mode;
    readMinutes: boolean;
    views: boolean;
    links: boolean;
    ctas: boolean;
  };
  fields: FieldDef[];
}

// ─── Body blocks ─────────────────────────────────────────────────────────────

/** A rich-text body: a TipTap / ProseMirror document (JSON). */
export interface RichMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface RichNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  marks?: RichMark[];
  text?: string;
}

export interface RichDoc {
  type: "doc";
  content: RichNode[];
}

// ─── Content ─────────────────────────────────────────────────────────────────

export interface ContentSummary {
  id: string;
  type: ContentType;
  typeLabel: string;
  status: ContentStatus;
  slug: string;
  title: string;
  subtype: string | null;
  subtypeLabel: string | null;
  isFeatured: boolean;
  views: number;
  publishedAt: string | null;
  scheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string } | null;
  subcategory: { id: string; name: string } | null;
  author: { id: string; name: string } | null;
  authorName: string | null;
  image: MediaRef | null;
  createdBy: { id: string; name: string } | null;
  updatedBy: { id: string; name: string } | null;
  placementCount: number;
  href: string | null;
  /** Set for pieces that came from the writer workspace. */
  editorialStatus?: "WRITING" | "SUBMITTED" | "IN_REVIEW" | "CHANGES_REQUESTED" | "APPROVED" | null;
  writer?: { id: string; name: string } | null;
}

export interface PlacementInput {
  sectionId: string;
  routeId: string;
  order: number;
  isPinned: boolean;
  isVisible: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface ContentPlacementRecord extends PlacementInput {
  id: string;
  section: { id: string; key: string; name: string; maxItems: number | null; page: { id: string; key: string; title: string } };
  route: { id: string; key: string; label: string; path: string; kind: RouteKind };
}

export interface ContentDetail {
  id: string;
  type: ContentType;
  status: ContentStatus;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  description: string | null;
  body: RichDoc;
  subtype: string | null;
  data: Record<string, unknown>;
  categoryId: string | null;
  subcategoryId: string | null;
  authorId: string | null;
  authorName: string | null;
  thumbnailId: string | null;
  featuredImageId: string | null;
  featuredImageAlt: string | null;
  featuredImageCaption: string | null;
  thumbnail: MediaRef | null;
  featuredImage: MediaRef | null;
  gallery: { id: string; imageId: string; caption: string | null; alt: string | null; order: number; image: MediaRef }[];
  videoUrl: string | null;
  links: { label: string; url: string }[];
  ctas: { label: string; url: string; style?: string }[];
  tags: string[];
  seo: SeoValue | null;
  interactive?: InteractiveValue | null;
  views: number;
  readMinutes: number | null;
  isFeatured: boolean;
  publishedAt: string | null;
  scheduledAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string } | null;
  updatedBy: { id: string; name: string } | null;
  images: Record<string, MediaRef>;
  placements: ContentPlacementRecord[];
  typeDef: ContentTypeDef;
}

export interface SeoValue {
  title?: string;
  description?: string;
  keywords?: string[];
  canonicalUrl?: string;
  ogImageId?: string | null;
  noIndex?: boolean;
}

// ─── Structure ───────────────────────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  isActive: boolean;
  showInMenu: boolean;
  seo: SeoValue | null;
  parentId: string | null;
  parent?: { id: string; name: string } | null;
  path?: string;
  contentCount: number;
  childCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PageRoute {
  id: string;
  pageId: string;
  key: string;
  label: string;
  path: string;
  kind: RouteKind;
  query: Record<string, string> | null;
  filter: Record<string, unknown> | null;
  isActive: boolean;
  order: number;
  categoryId: string | null;
  placementCount: number;
  page?: { id: string; key: string; title: string };
  category?: { id: string; name: string; parentId?: string | null } | null;
}

export interface PageSection {
  id: string;
  pageId: string;
  key: string;
  name: string;
  description: string | null;
  allowedTypes: ContentType[];
  routeKeys: string[];
  maxItems: number | null;
  source: SectionSource;
  sort: SectionSort;
  filter: Record<string, unknown> | null;
  layout: string | null;
  isVisible: boolean;
  order: number;
  placementCount: number;
  isCore: boolean;
  page?: { id: string; key: string; title: string; path?: string };
}

export interface SitePage {
  id: string;
  key: string;
  title: string;
  path: string;
  description?: string | null;
  isVisible: boolean;
  order?: number;
  seo?: SeoValue | null;
  routeCount?: number;
  sectionCount?: number;
  placementCount?: number;
  updatedAt?: string;
  routes: PageRoute[];
  sections: PageSection[];
}

export interface StructureTree {
  pages: SitePage[];
  categories: Category[];
}

/** /cms/content/placement-options */
export interface PlacementOptionSection {
  id: string;
  key: string;
  name: string;
  description: string | null;
  layout: string | null;
  source: SectionSource;
  maxItems: number | null;
  isVisible: boolean;
  placedCount: number;
  isFull: boolean;
  /** Serial sections: the title holding each serial (null = free); null for other sections. */
  slots?: (string | null)[] | null;
  eligible: boolean;
  reason: string | null;
}

export interface PlacementOptionRoute {
  id: string;
  key: string;
  label: string;
  path: string;
  kind: RouteKind;
  eligible: boolean;
  reason: string | null;
  sections: PlacementOptionSection[];
}

export interface PlacementOptionPage {
  id: string;
  key: string;
  title: string;
  path: string;
  isVisible: boolean;
  eligible: boolean;
  routes: PlacementOptionRoute[];
}

export interface Author {
  id: string;
  slug: string;
  name: string;
  designation: string | null;
  column: string | null;
  bio: string | null;
  isActive: boolean;
  order: number;
  avatarId: string | null;
  avatar: MediaRef | null;
  isColumnist: boolean;
  contentCount: number;
  href: string | null;
}

export interface MenuNode {
  id: string;
  label: string;
  type: "CUSTOM" | "PAGE" | "ROUTE" | "CATEGORY";
  url: string | null;
  icon: string | null;
  openInNewTab: boolean;
  isVisible: boolean;
  targetLive: boolean;
  order: number;
  parentId: string | null;
  pageId: string | null;
  routeId: string | null;
  categoryId: string | null;
  targetLabel: string | null;
  children: MenuNode[];
}

export interface Menu {
  id: string;
  key: string;
  name: string;
  description: string | null;
  itemCount: number;
  items: MenuNode[];
}

export interface ActivityLog {
  id: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  entityLabel: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}
