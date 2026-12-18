/** One platform block inside `profiles.profile_analyst` AI JSON. */
export interface ProfileAnalystPlatformScore {
  score: number;
  summary: string;
}

/**
 * Parsed `profiles.profile_analyst` json/jsonb (AI influencer analysis).
 * Field names match stored JSON (snake_case).
 */
export interface ProfileAnalystAiResult {
  categories: string[];
  overall_quality_score: number;
  reasoning: string;
  platform_scores: Record<string, ProfileAnalystPlatformScore>;
  content_style: string;
  audience_fit: string;
  recommendation: string;
}

export interface CreatorProfile {
  id: string;
  email: string;
  name: string;
  lastName?: string;
  dob?: string;
  phone: string;
  /** Line user ID (`profiles.line_id`), stored without a leading `@`. */
  lineId?: string;
  baseLocation: string;
  province?: string; // For when baseLocation is 'ต่างจังหวัด'
  /** Current address — house number (`profiles.address_house_no`). */
  addressHouseNo?: string;
  /** Current address — village / mooban (`profiles.address_village`). */
  addressVillage?: string;
  /** Current address — soi (`profiles.address_soi`). */
  addressSoi?: string;
  /** Current address — road (`profiles.address_road`). */
  addressRoad?: string;
  /** Current address — sub-district / tambon (`profiles.address_sub_district`). */
  addressSubDistrict?: string;
  /** Current address — district / amphure (`profiles.address_district`). */
  addressDistrict?: string;
  /** Current address — province (`profiles.address_province`). Distinct from registration `province`. */
  addressProvince?: string;
  /** Current address — postal code (`profiles.address_postal_code`). */
  addressPostalCode?: string;
  /**
   * Canonical category ids from `profiles.category_ids` (text[] of `creator_categories.id` as string).
   */
  categoryIds: string[];
  /**
   * Thai display labels for UI (derived from ids via `creator_categories.th_label` when ids are present).
   * Legacy rows may still have only label strings until backfill + save.
   */
  categories: string[];
  followers: number;
  profileImage?: string;
  socialAccounts: {
    facebook?: string;
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
    lemon8?: string;
  };
  followerCounts: {
    facebook?: number;
    instagram?: number;
    tiktok?: number;
    youtube?: number;
    twitter?: number;
    lemon8?: number;
  };
  /** Average budget per post (stored in Supabase `profiles.budget_per_post`). */
  budget?: number;
  // Approval status for admin workflow:
  // 0 = rejected, 1 = approved, 2 = inactive, 3 = pending
  approvalStatus: 0 | 1 | 2 | 3;
  status: 'general' | 'resident' | 'partner'; // บุคคลทั่วไป or ลูกบ้านแอสเซทไวส์ or แอสเซทไวส์ พาร์ทเนอร์
  projectName?: string; // For when status is 'resident'
  /** Raw invite type from register URL (stored in Supabase `profiles.type`). */
  type?: string;
  /** Contest year for pageant creators (stored in Supabase `profiles.pageant_year`). */
  pageantYear?: number;
  createdAt: string;
  // Authentication fields
  facebookId?: string; // Facebook user ID (for Facebook login)
  passwordHash?: string; // Hashed password (for traditional login)
  /** Access flags for admin/marketing dashboards. */
  isAdmin?: boolean;
  isMkt?: boolean;
  /** AI profile analysis from Supabase `profiles.profile_analyst` (JSON). */
  profileAnalyst?: ProfileAnalystAiResult;
  /** Non-JSON legacy text in `profile_analyst`, shown as a single block in admin. */
  profileAnalystLegacyText?: string;
}

/** Row from `creator_type` (canonical keys for `profiles.type`). */
export interface CreatorTypeRow {
  id: number;
  key: string;
  nameTh: string;
  nameEn: string;
  /** Controls `/register?type=…` form sections when set; null/unknown → standard form. */
  registrationFlow?: 'standard' | 'household' | 'pageant' | null;
}

export interface Project {
  id: string;
  name: string;
  type: 'condo' | 'house';
  location: string;
  description?: string;
  imageUrl?: string;
  /**
   * Fallback thumbnail URL from DB (`projects.thumb_url`) used when no uploaded image is set.
   */
  thumbUrl?: string;
  googleDriveUrl?: string;
  googleDrivePassword?: string;
  // Text status from DB: 'ready' | 'new' | 'sold_out'
  projectStatus?: string;
  startComm?: string;
  maxComm?: string;
  /**
   * When true, affiliate links page shows a promo label (table amounts stay unchanged).
   */
  commMultiplyEnabled?: boolean;
  /** Factor shown on the affiliate promo label (e.g. x2). Default 2. */
  commMultiplyFactor?: number;
  /** When true, sorted to the top of /affiliate project lists. */
  pinAffiliate?: boolean;
  /** When true, sorted to the top of /friendgetfriends project lists. */
  pinFgf?: boolean;
  baseUrl: string;
  createdAt: string;
  /** AssetWise CIS ProjectID (int). Stored as `projects.cis_id`. */
  cisId?: number;
}

export interface AffiliateLink {
  id: string;
  creatorId: string;
  campaignName: string;
  projectId?: string;
  campaignId?: string;
  url: string;
  postLinks?: string[];
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  subTitle?: string;
  detail: string;
  promotionImg?: string;
  bannerDesktopUrl?: string;
  bannerMobileUrl?: string;
  campaignKey?: string;
  leadTarget: string;
  budget: number;
  utmSource: string;
  utmMedium: string;
  utmId: string;
  utmCampaign: string;
  landingUrl: string;
  materialsUrl?: string;
  termsUrl?: string;
  projectIds: string[];
  startAt?: string;
  endAt?: string;
  isActive?: boolean;
  createdAt: string;
}

export interface Event {
  id: string;
  createdAt: string;
  name: string;
  date: string;
  desc?: string;
  dBanner?: string;
  mBanner?: string;
  location?: string;
  locationMapUrl?: string;
  /** URL slug for /event/[slug]. Generated from the event name. */
  slug?: string;
  /** When false, public /event does not show this event (admin can still manage & check-in). */
  isActive?: boolean;
}

export interface EventParticipant {
  id: string;
  eventId: string;
  creatorId: string;
  isShowup: boolean;
  isConfirm: boolean;
  submitAt: string;
  /** Bootcamp mission survey answers `{ q1: "...", q2: "..." }`. */
  surveyAnswers?: Record<string, string>;
  /** When the bootcamp mission survey was submitted. */
  surveySubmittedAt?: string;
  /** Bootcamp mission post URLs (FB/TikTok/IG). */
  missionPostLinks?: string[];
}

export type FgfLeadStatus = 'new' | 'contacting' | 'verified' | 'uploaded';

export interface FgfLead {
  id: string;
  referrerName: string;
  referrerLastName: string;
  referrerEmail: string;
  referrerTel: string;
  /** Session / app user id when submitter was logged in (matches DB `ref_uid`). */
  refUid?: string;
  referrerCreatorId?: string;
  leadName: string;
  leadLastName: string;
  leadEmail: string;
  leadTel: string;
  status: FgfLeadStatus;
  chosenProjectId?: string;
  /** Whether this lead was pushed to CIS (DB column `uploaded_to_crm`). */
  uploadedToCrm: boolean;
  uploadedAt?: string;
  uploadedBy?: string;
  /** Last CIS API response (DB column `crm_response`). */
  crmResponse?: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface FgfLeadProject {
  id: string;
  fgfLeadId: string;
  projectId: string;
  createdAt: string;
}

export interface FgfLeadWithProjects {
  lead: FgfLead;
  projectIds: string[];
}

export type UserRole = 'creator' | 'admin' | 'marketing';

/** Payload for `logServerError` — omit `created_at`; DB default uses Bangkok wall time. */
export interface LogServerErrorPayload {
  environment: string;
  source: string;
  severity: 'error' | 'warn';
  /** Prefer passing `error` for message/stack; use this to override the summary. */
  message?: string;
  stack?: string;
  error?: unknown;
  context?: Record<string, unknown> | null;
}

/** Payload for `logServerError` — omit `created_at`; DB default uses Bangkok wall time. */
export interface LogServerErrorPayload {
  environment: string;
  source: string;
  severity: 'error' | 'warn';
  /** Prefer passing `error` for message/stack; use this to override the summary. */
  message?: string;
  stack?: string;
  error?: unknown;
  context?: Record<string, unknown> | null;
}

export interface AffiliateMaterial {
  id: string;
  projectId?: string;
  title: string;
  description?: string;
  fileUrl: string;            // AWS S3 public URL
  fileType: 'image' | 'pdf' | 'video';
  createdAt: string;
  updatedAt?: string;
  s3Key?: string;
}