export function getApiBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  if (typeof window !== "undefined") {
    return `${window.location.origin}/api/v1`;
  }
  return "/api/v1";
}

export interface PublicSettings {
  identity: {
    name?: string;
    tagline?: string;
    primary_color?: string;
  };
  education_systems: string[];
  subjects: string[];
  levels: string[];
  maintenance: {
    enabled: boolean;
    message: string;
  };
  flags: Record<string, boolean>;
}

export interface PublicPlan {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  tier?: string;
  amount_minor: number;
  currency: string;
  billing_cycle: string;
  features: string[] | Record<string, unknown>;
}

export interface PublicReview {
  id: string;
  author_name: string;
  track: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface PublicReviewsResponse {
  items: PublicReview[];
  total: number;
  average_rating: number | null;
}

export async function fetchPublicSettings(): Promise<PublicSettings | null> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/settings/public`);
    if (!res.ok) return null;
    return (await res.json()) as PublicSettings;
  } catch {
    return null;
  }
}

export async function fetchPublicPlans(): Promise<PublicPlan[]> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/subscriptions/plans/public`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as PublicPlan[]) : [];
  } catch {
    return [];
  }
}

export async function fetchPublicReviews(): Promise<PublicReviewsResponse> {
  try {
    const res = await fetch(`${getApiBaseUrl()}/reviews/public`);
    if (!res.ok) return { items: [], total: 0, average_rating: null };
    const data = (await res.json()) as Partial<PublicReviewsResponse>;
    return {
      items: Array.isArray(data.items) ? data.items : [],
      total: typeof data.total === "number" ? data.total : 0,
      average_rating: typeof data.average_rating === "number" ? data.average_rating : null,
    };
  } catch {
    return { items: [], total: 0, average_rating: null };
  }
}

export async function submitPublicReview(payload: {
  author_name: string;
  track: string;
  rating: number;
  comment: string;
}): Promise<{ id: string; status: string; message: string }> {
  const res = await fetch(`${getApiBaseUrl()}/reviews/public`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      errMsg = json?.error?.message || json?.detail || errMsg;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }
  return (await res.json()) as { id: string; status: string; message: string };
}

export async function subscribeNewsletter(payload: {
  email: string;
  source: "footer" | "ios_waitlist" | "download_section";
  locale: "fr" | "en";
}): Promise<{ id: string; email: string; source: string; status: string; message: string }> {
  const res = await fetch(`${getApiBaseUrl()}/newsletter/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      errMsg = json?.error?.message || json?.detail || errMsg;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }
  return (await res.json()) as {
    id: string;
    email: string;
    source: string;
    status: string;
    message: string;
  };
}

export async function submitContact(payload: {
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
}): Promise<{ ticket_id: string; status: string; message: string }> {
  const res = await fetch(`${getApiBaseUrl()}/support/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      errMsg = json?.error?.message || json?.detail || errMsg;
    } catch {
      // ignore non-json
    }
    throw new Error(errMsg);
  }
  return (await res.json()) as { ticket_id: string; status: string; message: string };
}
