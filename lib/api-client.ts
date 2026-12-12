import type { components } from "./api-types";

export type Schemas = components["schemas"];

export type AdminUser = Schemas["AdminUserOut"];
export type AdminLoginResponse = Schemas["AdminLoginResponse"];
export type AdminDashboardCounts = Schemas["AdminDashboardCountsOut"];
export type VerificationQueueItem = Schemas["VerificationQueueItemOut"];
export type VerificationQueueResponse = Schemas["VerificationQueueResponse"];
export type VerificationItemDetail = Schemas["VerificationItemDetailOut"];
export type VerifyContentResponse = Schemas["VerifyContentResponse"];
export type AdminQuestionEditInput = Schemas["AdminQuestionEditInput"];
export type AdminQuestionEditResponse = Schemas["AdminQuestionEditResponse"];
export type ModerationReportsListResponse = Schemas["ModerationReportsListResponse"];
export type ModerationReportDetailResponse = Schemas["ModerationReportDetailResponse"];
export type ResolveReportResponse = Schemas["ResolveReportResponse"];
export type HardDeleteResponse = Schemas["HardDeleteResponse"];
export type AdminConsumerUserRow = Schemas["AdminConsumerUserRowOut"];
export type AdminConsumerUserListResponse = Schemas["AdminConsumerUserListResponse"];
export type AdminSubscriptionOrderListResponse = Schemas["AdminSubscriptionOrderListResponse"];
export type AdminTaxonomyResponse = Schemas["AdminTaxonomyResponse"];
export type AdminExamOut = Schemas["AdminExamOut"];
export type AdminStandbyVaultListResponse = Schemas["AdminStandbyVaultListResponse"];
export type AdminPipelineFlags = Schemas["AdminPipelineFlagsOut"];

export interface AdminPlatformVersionConfig {
  min_supported_version?: string;
  latest_version?: string;
  store_url?: string;
}

export type CampaignIconKey =
  | "default"
  | "republic"
  | "independence"
  | "gandhi_jayanti"
  | "new_year"
  | "makar_sankranti"
  | "vasant_panchami"
  | "mahashivratri"
  | "holi"
  | "eid"
  | "raksha_bandhan"
  | "janmashtami"
  | "ganesh_chaturthi"
  | "navratri"
  | "diwali"
  | "chhath"
  | "guru_nanak"
  | "christmas"
  | "teachers_day"
  | "childrens_day"
  | "exam_special"
  | "mega_offer";
export type CampaignSplashFit = "contain" | "cover";
export type CampaignSplashFrequency = "every_launch" | "once_per_day" | "once_per_campaign";

export interface CampaignSplashConfig {
  enabled: boolean;
  image_url: string;
  bg_color?: string;
  fit?: CampaignSplashFit;
  duration_ms?: number;
  start_at?: string | null;
  end_at?: string | null;
  frequency?: CampaignSplashFrequency;
}

export interface CampaignOtaConfig {
  urgent?: boolean;
  message?: string | null;
}

export interface CampaignConfig {
  id: string;
  enabled: boolean;
  start_at?: string | null;
  end_at?: string | null;
  icon_key?: CampaignIconKey;
  splash?: CampaignSplashConfig | null;
  ota?: CampaignOtaConfig | null;
}

export interface AdminAppVersionConfig {
  ios: {
    min_supported_version: string;
    latest_version: string;
    store_url: string;
  };
  android: {
    min_supported_version: string;
    latest_version: string;
    store_url: string;
  };
  force_update_message: string;
  server_time?: string | null;
  campaign?: CampaignConfig | null;
}

export interface AdminAppVersionPatchInput {
  ios?: AdminPlatformVersionConfig;
  android?: AdminPlatformVersionConfig;
  force_update_message?: string;
  campaign?: CampaignConfig | null;
}
export type AdminAuditLogListResponse = Schemas["AdminAuditLogListResponse"];

export interface TelegramPublicationRow {
  id: string;
  contentType: string;
  contentId: string;
  channelId: string;
  status: string;
  telegramMessageId?: number | null;
  ogVersion: number;
  shareUrl: string;
  errorMessage?: string | null;
  triggeredBy: string;
  scheduledFor?: string | null;
  postedAt?: string | null;
  createdAt?: string | null;
}

export interface AdminTelegramStatusResponse {
  enabled: boolean;
  botConfigured: boolean;
  bot?: { id?: number; username?: string | null; firstName?: string | null } | null;
  defaultChannelId?: string | null;
  sectorChannels: Record<string, string>;
  autoPublishTypes: string[];
  dailyCap: number;
  minIntervalMinutes: number;
  sentToday: number;
  publications: TelegramPublicationRow[];
}

export interface AdminTelegramDetectResponse {
  discoveredChannels: Array<{ id: string; title?: string; username?: string | null; type?: string }>;
  checkedChannel?: { ok: boolean; id: string; title?: string; username?: string | null; type?: string; error?: string } | null;
}

export interface AdminTelegramPreviewResponse {
  contentType: string;
  contentId: string;
  deliveryMode: "poll" | "message";
  textHtml: string;
  previewUrl: string;
  ctaUrl: string;
  ctaLabel: string;
  ogImageUrl?: string | null;
  pollQuestion?: string | null;
  pollDescription?: string | null;
  pollOptions?: string[];
  pollCorrectOptionIndex?: number | null;
  pollExplanation?: string | null;
  recommendedChannelId?: string | null;
}

export interface ExamCalendarItem {
  id: string;
  sector_id: string;
  exam_id: string;
  exam_name: string;
  tier_name?: string | null;
  notification_date?: string | null;
  application_end_date?: string | null;
  admit_card_date?: string | null;
  exam_date?: string | null;
  is_active: boolean;
  is_priority_boosted: boolean;
  source_url?: string | null;
}

const DEFAULT_API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://api.sarthi99.com"
    : "http://localhost:8000";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, "");

let memoryCsrfToken: string | null = null;

export function setMemoryCsrfToken(token: string | null) {
  memoryCsrfToken = token;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export class ApiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});

  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrf = readCookie("admin_csrf") || memoryCsrfToken;
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  if (res.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { detail: text };
    }
  }

  if (!res.ok) {
    const detail =
      typeof payload === "object" &&
      payload !== null &&
      "detail" in payload &&
      typeof (payload as { detail: unknown }).detail === "string"
        ? (payload as { detail: string }).detail
        : `Request failed (${res.status})`;
    throw new ApiError(res.status, detail);
  }

  return payload as T;
}

function toQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const adminApi = {
  // Auth
  me: () => apiRequest<AdminUser>("/admin/auth/me"),
  login: async (email: string, password: string) => {
    const res = await apiRequest<AdminLoginResponse>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setMemoryCsrfToken(res.csrfToken);
    return res;
  },
  changePassword: async (currentPassword: string, newPassword: string) => {
    const res = await apiRequest<AdminLoginResponse>("/admin/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setMemoryCsrfToken(res.csrfToken);
    return res;
  },
  logout: async () => {
    const res = await apiRequest<Schemas["AdminLogoutResponse"]>("/admin/auth/logout", {
      method: "POST",
    });
    setMemoryCsrfToken(null);
    return res;
  },

  // Dashboard
  dashboard: () => apiRequest<AdminDashboardCounts>("/admin/dashboard"),

  // Verification Queue & Question Editor
  verificationQueue: (params: {
    content_type?: string;
    verification_status?: string;
    is_ai_generated?: boolean;
    search?: string;
    offset?: number;
    limit?: number;
  }) => apiRequest<VerificationQueueResponse>(`/admin/verification-queue${toQuery(params)}`),

  verificationDetail: (contentType: string, itemId: string) =>
    apiRequest<VerificationItemDetail>(`/admin/verification-queue/${contentType}/${itemId}`),

  verifyContent: (
    contentType: string,
    itemId: string,
    payload: Schemas["VerifyContentInput"]
  ) =>
    apiRequest<VerifyContentResponse>(`/admin/verify/${contentType}/${itemId}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  editQuestion: (questionId: string, payload: AdminQuestionEditInput) =>
    apiRequest<AdminQuestionEditResponse>(`/admin/questions/${questionId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  cancelTest: (testId: string, reason: string) =>
    apiRequest<Schemas["AdminTestLifecycleResponse"]>(`/admin/tests/${testId}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
  archiveTest: (testId: string) =>
    apiRequest<Schemas["AdminTestLifecycleResponse"]>(`/admin/tests/${testId}/archive`, {
      method: "POST",
    }),
  unarchiveTest: (testId: string) =>
    apiRequest<Schemas["AdminTestLifecycleResponse"]>(`/admin/tests/${testId}/unarchive`, {
      method: "POST",
    }),
  toggleFeature: (contentType: string, itemId: string, isFeatured: boolean) =>
    apiRequest<Schemas["AdminFeatureToggleResponse"]>(`/admin/content/${contentType}/${itemId}/feature`, {
      method: "POST",
      body: JSON.stringify({ isFeatured }),
    }),

  // Moderation & Reports
  listReports: (params: {
    source?: string;
    status?: string;
    content_type?: string;
    taken_down_only?: boolean;
    auto_flagged_psychometrics?: boolean;
    offset?: number;
    limit?: number;
  }) => apiRequest<ModerationReportsListResponse>(`/admin/reports${toQuery(params)}`),

  reportDetail: (source: string, contentType: string, contentId: string) =>
    apiRequest<ModerationReportDetailResponse>(`/admin/reports/${source}/${contentType}/${contentId}`),

  resolveReport: (
    source: string,
    contentType: string,
    contentId: string,
    payload: Schemas["ResolveReportInput"]
  ) =>
    apiRequest<ResolveReportResponse>(`/admin/reports/${source}/${contentType}/${contentId}/resolve`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  hardDeleteContent: (contentType: string, itemId: string, reason?: string, force = false) =>
    apiRequest<HardDeleteResponse>(
      `/admin/content/${contentType}/${itemId}/hard-delete${toQuery({ reason, force: force || undefined })}`,
      { method: "DELETE" }
    ),

  // Users & Subscription Orders
  listUsers: (params: {
    search?: string;
    is_verified?: boolean;
    is_suspended?: boolean;
    subscription_status?: string;
    offset?: number;
    limit?: number;
  }) => apiRequest<AdminConsumerUserListResponse>(`/admin/users${toQuery(params)}`),

  toggleVerifiedBadge: (userId: string, payload: Schemas["AdminVerifiedBadgeInput"]) =>
    apiRequest<AdminConsumerUserRow>(`/admin/users/${userId}/verified-badge`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  suspendUser: (userId: string, payload: Schemas["AdminSuspendUserInput"]) =>
    apiRequest<AdminConsumerUserRow>(`/admin/users/${userId}/suspend`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  proOverride: (userId: string, payload: Schemas["AdminProOverrideInput"]) =>
    apiRequest<AdminConsumerUserRow>(`/admin/users/${userId}/pro-override`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listSubscriptionOrders: (params: {
    user_id?: string;
    status?: string;
    search?: string;
    offset?: number;
    limit?: number;
  }) => apiRequest<AdminSubscriptionOrderListResponse>(`/admin/subscription-orders${toQuery(params)}`),

  // Team (super_admin)
  listTeam: (params?: { role?: string; is_active?: boolean }) =>
    apiRequest<AdminUser[]>(`/admin/team${toQuery(params || {})}`),
  createTeamMember: (payload: Schemas["AdminTeamCreateInput"]) =>
    apiRequest<AdminUser>("/admin/team", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateTeamMember: (adminId: string, payload: Schemas["AdminTeamUpdateInput"]) =>
    apiRequest<AdminUser>(`/admin/team/${adminId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  resetTeamPassword: (adminId: string, temporaryPassword: string) =>
    apiRequest<AdminUser>(`/admin/team/${adminId}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ temporaryPassword }),
    }),

  // Taxonomy & Exam Calendar
  getTaxonomy: () => apiRequest<AdminTaxonomyResponse>("/admin/taxonomy"),
  createSector: (payload: Schemas["AdminCreateSectorInput"]) =>
    apiRequest<Schemas["AdminSectorOut"]>("/admin/taxonomy/sectors", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createExam: (payload: Schemas["AdminCreateExamInput"]) =>
    apiRequest<AdminExamOut>("/admin/taxonomy/exams", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateExam: (examId: string, payload: Schemas["AdminUpdateExamInput"]) =>
    apiRequest<AdminExamOut>(`/admin/taxonomy/exams/${examId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  createSubject: (payload: Schemas["AdminCreateSubjectInput"]) =>
    apiRequest<Schemas["AdminSubjectOut"]>("/admin/taxonomy/subjects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createTopic: (payload: Schemas["AdminCreateTopicInput"]) =>
    apiRequest<{ id: string; subjectId: string; name: string }>("/admin/taxonomy/topics", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listCommunityExams: () => apiRequest<AdminExamOut[]>("/admin/taxonomy/community-exams"),
  resolveCommunityExam: (examId: string, payload: Schemas["AdminResolveCommunityExamInput"]) =>
    apiRequest<{ status: string }>(`/admin/taxonomy/community-exams/${examId}/resolve`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listExamCalendar: (params?: { sector_id?: string; is_active?: boolean }) =>
    apiRequest<ExamCalendarItem[]>(`/admin/exam-calendar${toQuery(params || {})}`),
  createExamCalendar: (payload: Record<string, unknown>) =>
    apiRequest<ExamCalendarItem>("/admin/exam-calendar", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateExamCalendar: (calendarId: string, payload: Record<string, unknown>) =>
    apiRequest<ExamCalendarItem>(`/admin/exam-calendar/${calendarId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteExamCalendar: (calendarId: string) =>
    apiRequest<void>(`/admin/exam-calendar/${calendarId}`, { method: "DELETE" }),
  syncExamCalendarSeed: () =>
    apiRequest<{ status: string; stats: Record<string, number> }>("/admin/exam-calendar/sync-seed", {
      method: "POST",
    }),

  // Ops, Vault, Announcements, Audit Logs
  listStandbyVault: (params: {
    sector_id?: string;
    subject?: string;
    is_used?: boolean;
    offset?: number;
    limit?: number;
  }) => apiRequest<AdminStandbyVaultListResponse>(`/admin/standby-vault${toQuery(params)}`),
  updateStandbyVault: (id: string, payload: Schemas["AdminStandbyVaultPatchInput"]) =>
    apiRequest<Schemas["AdminStandbyVaultOut"]>(`/admin/standby-vault/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteStandbyVault: (id: string) =>
    apiRequest<{ status: string; id: string }>(`/admin/standby-vault/${id}`, { method: "DELETE" }),
  getPipelineFlags: () => apiRequest<AdminPipelineFlags>("/admin/ops/flags"),
  getAppVersionConfig: () => apiRequest<AdminAppVersionConfig>("/admin/ops/app-version"),
  updateAppVersionConfig: (payload: AdminAppVersionPatchInput) =>
    apiRequest<AdminAppVersionConfig>("/admin/ops/app-version", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  previewAnnouncement: (payload: Schemas["AdminAnnouncementInput"]) =>
    apiRequest<Schemas["AdminAnnouncementPreviewResponse"]>("/admin/announcements/preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  sendAnnouncement: (payload: Schemas["AdminAnnouncementInput"]) =>
    apiRequest<Schemas["AdminAnnouncementSendResponse"]>("/admin/announcements/send", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listAuditLogs: (params: {
    actor_id?: string;
    action?: string;
    target_type?: string;
    target_id?: string;
    offset?: number;
    limit?: number;
  }) => apiRequest<AdminAuditLogListResponse>(`/admin/audit-logs${toQuery(params)}`),

  // Telegram Channel Publishing
  getTelegramStatus: () => apiRequest<AdminTelegramStatusResponse>("/admin/telegram/status"),
  detectTelegramChannels: (channelId?: string) =>
    apiRequest<AdminTelegramDetectResponse>(
      `/admin/telegram/detect-channels${channelId ? `?channel_id=${encodeURIComponent(channelId)}` : ""}`,
      { method: "POST" }
    ),
  previewTelegramPost: (payload: {
    contentType: "challenge" | "reel" | "test" | "post";
    contentId: string;
    customHook?: string;
    ctaLabel?: string;
    ogVersion?: number;
  }) =>
    apiRequest<AdminTelegramPreviewResponse>("/admin/telegram/preview", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  publishToTelegram: (payload: {
    contentType: "challenge" | "reel" | "test" | "post";
    contentId: string;
    channelId?: string;
    customHook?: string;
    ctaLabel?: string;
    forceRepost?: boolean;
  }) =>
    apiRequest<{
      status: string;
      publication_id?: string;
      channel_id?: string;
      telegram_message_id?: number;
      share_url?: string;
      og_version?: number;
      og_image_url?: string;
    }>("/admin/telegram/publish", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  sendTelegramTestPing: (payload: { channelId?: string; testUrl?: string }) =>
    apiRequest<{ ok: boolean; message_id?: number; chat_id?: string }>("/admin/telegram/test-ping", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
