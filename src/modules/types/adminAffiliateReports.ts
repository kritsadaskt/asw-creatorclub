export type AdminAffiliateTopCreatorRow = {
  creatorId: string;
  displayName: string;
  /** Raw `profiles.type` for `CreatorBadge` (badge hidden for บุคคลทั่วไป). */
  inviteType: string;
  linkCount: number;
  totalClicks: number | null;
};

export type AdminAffiliateTopProjectRow = {
  projectId: string | null;
  projectName: string;
  linkCount: number;
  creatorCount: number;
};

/** One affiliate link row with submitted post URLs (`post_links`) for admin review. */
export type AdminAffiliateSubmittedPostLinkRow = {
  linkId: string;
  creatorId: string;
  displayName: string;
  inviteType: string;
  /** Thai category labels for the creator, joined for display and CSV export. */
  categories: string;
  campaignName: string;
  affiliateUrl: string;
  postLinks: string[];
  projectName: string;
  createdAt: string;
};

export type AdminAffiliateReportsResponse = {
  /** All non-admin creators with affiliate links; client sorts and slices to top 10. */
  topCreators: AdminAffiliateTopCreatorRow[];
  topProjects: AdminAffiliateTopProjectRow[];
  shlinkConfigured: boolean;
  totalLinks: number;
  totalClicks: number | null;
  /** Affiliate rows (non-admin) with at least one post URL in `post_links`; same length as `submittedPostAffiliateLinks`. */
  linksWithSubmittedPosts: number;
  submittedPostAffiliateLinks: AdminAffiliateSubmittedPostLinkRow[];
  /** Latest Shlink sync time (UTC ISO) from `affiliate_link_click_stats`, if any. */
  statsSyncedAt?: string | null;
};
