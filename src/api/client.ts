import * as Device from "expo-device";

import { getApiBase, parseApiDetail } from "../utils/format";
import type {
  BlogAuthor,
  BlogComment,
  BlogPostCard,
  BlogPostsList,
  BlogPostWrite,
  BlogSection,
  BlogTag,
} from "./blogTypes";
import type {
  CalculationRequest,
  Car,
  CarsList,
  CatalogBrand,
  CatalogTreeBrand,
  ChatListItem,
  ChatMessage,
  DealerOffer,
  DealerPublicProfile,
  FaqItem,
  Me,
  TokenOut,
} from "./types";
import { getAccessToken, getRefreshToken, saveTokens } from "../auth/storage";
import {PD_CONSENT_VERSION,type SubmissionConsent} from "../lib/processingConsent";

type FetchOptions = {
  method?: string;
  body?: unknown;
  token?: string | null;
  formData?: FormData;
  skipAuth?: boolean;
  retried?: boolean;
  timeoutMs?: number;
};

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs?: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs ?? (options.body instanceof FormData ? 90_000 : 30_000));
  try { return await fetch(url, { ...options, signal: controller.signal }); }
  catch (error) { if (controller.signal.aborted) throw new Error("Сервер долго не отвечает. Проверьте соединение и результат действия перед повтором."); if (error instanceof TypeError) throw new Error("Не удалось связаться с сервером. Проверьте интернет и попробуйте ещё раз."); throw error; }
  finally { clearTimeout(timer); }
}

let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const refresh = await getRefreshToken();
    if (!refresh) throw new Error("Нет refresh token");
    const res = await fetchWithTimeout(`${getApiBase()}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refresh_token: refresh,
        device_name: Device.modelName ?? "Avtovozom App",
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(parseApiDetail(body));
    const data = body as TokenOut;
    await saveTokens(data.access_token, data.refresh_token ?? refresh);
    return data.access_token;
  })().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

export async function apiFetch<T>(path: string, opts: FetchOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  let token = opts.token;
  if (!opts.skipAuth && token === undefined) token = await getAccessToken();

  if (opts.formData) {
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
  } else if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetchWithTimeout(`${getApiBase()}${path}`, {
    method: opts.method ?? (opts.body || opts.formData ? "POST" : "GET"),
    headers,
    body: opts.formData ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  }, opts.timeoutMs);

  if (res.status === 401 && !opts.skipAuth && !opts.retried) {
    try {
      const newToken = await refreshAccessToken();
      return apiFetch<T>(path, { ...opts, token: newToken, retried: true });
    } catch {
      throw new Error("Сессия истекла");
    }
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(parseApiDetail(body));
  return body as T;
}

export const api = {
  health: () => apiFetch<{ status: string }>("/health", { skipAuth: true }),

  login: (email: string, password: string) =>
    apiFetch<TokenOut>("/auth/login", {
      skipAuth: true,
      body: { email, password, device_name: Device.modelName ?? "Avtovozom App" },
    }),

  registerStart: (email: string, phone: string, full_name: string, consent:SubmissionConsent) =>
    apiFetch<{ ok: boolean; message: string }>("/auth/register/start", {
      skipAuth: true,
      body: { email, phone, full_name, ...consent },
    }),

  registerVerify: (email: string, code: string) =>
    apiFetch<TokenOut & { ok: boolean; message: string }>("/auth/register/verify", {
      skipAuth: true,
      body: { email, code },
    }),

  passwordResetStart: (email: string) =>
    apiFetch<{ ok: boolean; message: string }>("/auth/password-reset/start", {
      skipAuth: true,
      body: { email },
    }),

  passwordResetConfirm: (token: string, new_password: string) =>
    apiFetch<{ ok: boolean; message: string }>("/auth/password-reset/confirm", {
      skipAuth: true,
      body: { token, new_password },
    }),

  logoutSession: (refresh_token: string) =>
    apiFetch<{ ok: boolean }>("/auth/logout-session", {
      skipAuth: true,
      body: { refresh_token },
    }),

  me: () => apiFetch<Me>("/auth/me"),

  getCars: (params: URLSearchParams) =>
    apiFetch<CarsList>(`/cars?${params.toString()}`, { skipAuth: true }),

  getCar: (id: number) => apiFetch<Car>(`/cars/${id}`, { skipAuth: true }),

  getCatalogBrands: () => apiFetch<CatalogBrand[]>("/catalog/brands", { skipAuth: true }),

  getCatalogTree: () => apiFetch<CatalogTreeBrand[]>("/catalog/tree", { skipAuth: true }),

  getFavoriteIds: () => apiFetch<{ car_ids: number[] }>("/favorites/ids"),

  getFavorites: (page = 1) =>
    apiFetch<CarsList>(`/favorites?page=${page}&limit=24&photo_limit=3`),

  addFavorite: (carId: number) => apiFetch<{ favorited: boolean }>(`/favorites/${carId}`, { method: "POST" }),

  removeFavorite: (carId: number) =>
    apiFetch<{ favorited: boolean }>(`/favorites/${carId}`, { method: "DELETE" }),

  updateProfile: (data: { full_name?: string; phone?: string; display_name?: string }) =>
    apiFetch<Me>("/profile", { method: "PATCH", body: data }),

  changePassword: (old_password: string, new_password: string) =>
    apiFetch<{ ok: boolean }>("/profile/password", { body: { old_password, new_password } }),

  createRequest: (car_id: number, comment = "") =>
    apiFetch<CalculationRequest>("/requests", { body: { car_id, comment } }),

  createLead: (data: SubmissionConsent & {
    email: string;
    phone: string;
    full_name: string;
    car_id: number;
    comment: string;
  }) => apiFetch<{ ok: boolean; request_id: number; platform_chat_id: number | null; message: string }>(
    "/requests/lead",
    { skipAuth: true, body: data }
  ),

  createFreeformLead: (data: SubmissionConsent & { email: string; phone: string; full_name: string; comment: string }) =>
    apiFetch<{ ok: boolean; message: string }>("/requests/freeform-lead", { skipAuth: true, body: data }),

  getMyRequests: () => apiFetch<CalculationRequest[]>("/requests/my"),

  getDealerRequests: () => apiFetch<CalculationRequest[]>("/dealer/requests"),

  submitOffer: (requestId: number, data: { total_price: number; currency: string; eta_days?: number; terms_text: string }) =>
    apiFetch<DealerOffer>(`/requests/${requestId}/offers`, { body: data }),

  selectOffer: (offerId: number) => apiFetch<DealerOffer>(`/offers/${offerId}/select`, { method: "POST" }),

  getChats: () => apiFetch<ChatListItem[]>("/chats/my"),

  getMessages: (chatId: number, limit = 80, offset = 0) =>
    apiFetch<ChatMessage[]>(`/chats/${chatId}/messages?limit=${limit}&offset=${offset}`),

  sendMessage: (chatId: number, formData: FormData) =>
    apiFetch<ChatMessage>(`/chats/${chatId}/messages`, { formData }),

  getFaq: () => apiFetch<FaqItem[]>("/faq", { skipAuth: true }),

  sendGuestMessage: (text: string, guest_token: string | null, pdConsent:boolean) =>
    apiFetch<{ guest_token: string; chat_id: number; message: ChatMessage }>(
      "/public/guest-chats/messages",
      { skipAuth: true, body: { text, guest_token: guest_token || null, pd_consent:pdConsent,consent_version:PD_CONSENT_VERSION } }
    ),

  getGuestMessages: (guestToken: string, limit = 80, offset = 0) =>
    apiFetch<ChatMessage[]>(
      `/public/guest-chats/${encodeURIComponent(guestToken)}/messages?limit=${limit}&offset=${offset}`,
      { skipAuth: true }
    ),

  getGuestChat: (guestToken: string) =>
    apiFetch<ChatListItem>(`/public/guest-chats/${encodeURIComponent(guestToken)}`, { skipAuth: true }),

  customsEstimate: (payload: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>("/public/customs-calculator/estimate", {
      skipAuth: true,
      body: payload,
    }),

  getDealerProfile: (userId: number) =>
    apiFetch<DealerPublicProfile>(`/public/dealers/${userId}`, { skipAuth: true }),

  // Bind device writes to the original session, even if the user logs out in flight.
  registerPushDevice: (platform: string, push_token: string, token: string) =>
    apiFetch<{ ok: boolean }>("/devices/register", {
      token, retried: true, timeoutMs: 6000,
      body: { platform, push_token, device_name: Device.modelName ?? "Avtovozom App" },
    }),

  unregisterPushDevice: (push_token: string, token: string) =>
    apiFetch<{ ok: boolean }>(`/devices/${encodeURIComponent(push_token)}`, {
      method: "DELETE", token, retried: true, timeoutMs: 2500,
    }),

  getBlogSections: () => apiFetch<BlogSection[]>("/blog/sections", { skipAuth: true }),

  getBlogTags: (limit = 12) =>
    apiFetch<BlogTag[]>(`/blog/tags?limit=${limit}`, { skipAuth: true }),

  getBlogPosts: (params: URLSearchParams) =>
    apiFetch<BlogPostsList>(`/blog/posts?${params.toString()}`, { skipAuth: true }),

  getBlogPost: (slug: string) =>
    apiFetch<BlogPostCard>(`/blog/posts/${encodeURIComponent(slug)}`),

  getBlogRelated: (brandId?: number | null, modelId?: number | null, limit = 3) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (brandId) params.set("brand_id", String(brandId));
    if (modelId) params.set("model_id", String(modelId));
    return apiFetch<BlogPostCard[]>(`/blog/related?${params}`, { skipAuth: true });
  },

  getBlogAuthor: (slug: string, page = 1) =>
    apiFetch<{ author: BlogAuthor; items: BlogPostCard[]; total: number; page: number }>(
      `/blog/authors/${encodeURIComponent(slug)}?page=${page}&limit=12`,
      { skipAuth: true }
    ),

  getMyBlogPosts: (status = "") => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch<BlogPostCard[]>(`/blog/me/posts${qs}`);
  },

  getMyBlogPost: (postId: number) => apiFetch<BlogPostCard>(`/blog/me/posts/${postId}`),

  createBlogPost: (payload: Partial<BlogPostWrite> = {}) =>
    apiFetch<BlogPostCard>("/blog/me/posts", { body: payload }),

  updateBlogPost: (postId: number, payload: BlogPostWrite) =>
    apiFetch<BlogPostCard>(`/blog/me/posts/${postId}`, { method: "PUT", body: payload }),

  submitBlogPost: (postId: number) =>
    apiFetch<BlogPostCard>(`/blog/me/posts/${postId}/submit`, { method: "POST" }),

  withdrawBlogPost: (postId: number) =>
    apiFetch<BlogPostCard>(`/blog/me/posts/${postId}/withdraw`, { method: "POST" }),

  deleteBlogPost: (postId: number) =>
    apiFetch<{ ok: boolean }>(`/blog/me/posts/${postId}`, { method: "DELETE" }),

  uploadBlogImage: (formData: FormData) =>
    apiFetch<{ url: string }>("/blog/uploads", { formData }),

  likeBlogPost: (slug: string) =>
    apiFetch<{ liked: boolean; like_count: number }>(
      `/blog/posts/${encodeURIComponent(slug)}/likes`,
      { method: "POST" }
    ),

  addBlogComment: (slug: string, body: string, parent_id?: number | null) =>
    apiFetch<BlogComment>(`/blog/posts/${encodeURIComponent(slug)}/comments`, {
      body: { body, parent_id: parent_id ?? null },
    }),

  deleteBlogComment: (commentId: number) =>
    apiFetch<{ ok: boolean }>(`/blog/comments/${commentId}`, { method: "DELETE" }),

  likeBlogComment: (commentId: number) =>
    apiFetch<{ liked: boolean; like_count: number }>(`/blog/comments/${commentId}/likes`, {
      method: "POST",
    }),
};
