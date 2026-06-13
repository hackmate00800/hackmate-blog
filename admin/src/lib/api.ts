const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

interface FetchOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("hackmate_admin_token");
}

function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("hackmate_admin_refresh_token");
}

function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem("hackmate_admin_token", accessToken);
  localStorage.setItem("hackmate_admin_refresh_token", refreshToken);
}

function clearTokens(): void {
  localStorage.removeItem("hackmate_admin_token");
  localStorage.removeItem("hackmate_admin_refresh_token");
}

async function refreshAccessToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      clearTokens();
      return false;
    }

    const data = await res.json();
    if (data.accessToken && data.refreshToken) {
      setTokens(data.accessToken, data.refreshToken);
      return true;
    }
    return false;
  } catch {
    clearTokens();
    return false;
  }
}

async function request<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { params, ...fetchOpts } = options;

  let url = `${API_BASE}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") {
        searchParams.append(key, String(value));
      }
    });
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOpts.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const isFormData = fetchOpts.body instanceof FormData;
  if (isFormData) {
    delete headers["Content-Type"];
  }

  const res = await fetch(url, {
    ...fetchOpts,
    headers,
  });

  if (res.status === 401 && token) {
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = refreshAccessToken();
    }

    const refreshed = await refreshPromise;
    isRefreshing = false;
    refreshPromise = null;

    if (refreshed) {
      const newToken = getToken();
      headers["Authorization"] = `Bearer ${newToken}`;

      const retryRes = await fetch(url, {
        ...fetchOpts,
        headers,
      });

      if (!retryRes.ok) {
        const errorData = await retryRes.json().catch(() => ({}));
        throw new ApiError(
          retryRes.status,
          errorData.message || retryRes.statusText,
          errorData
        );
      }

      if (retryRes.status === 204) return {} as T;
      return retryRes.json();
    } else {
      clearTokens();
      if (typeof window !== "undefined") {
        window.location.href = "/admin/login";
      }
      throw new ApiError(401, "Session expired. Please login again.");
    }
  }

  if (!res.ok) {
    let errorData;
    try {
      errorData = await res.json();
    } catch {
      errorData = {};
    }
    throw new ApiError(
      res.status,
      errorData.message || errorData.error || res.statusText,
      errorData
    );
  }

  if (res.status === 204) return {} as T;
  return res.json();
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = "ApiError";
  }
}

export const api = {
  get<T>(endpoint: string, options?: FetchOptions): Promise<T> {
    return request<T>(endpoint, { ...options, method: "GET" });
  },
  post<T>(endpoint: string, body?: any, options?: FetchOptions): Promise<T> {
    return request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
      headers:
        body instanceof FormData
          ? { ...(options?.headers as Record<string, string>) }
          : { "Content-Type": "application/json", ...(options?.headers as Record<string, string>) },
    });
  },
  put<T>(endpoint: string, body?: any, options?: FetchOptions): Promise<T> {
    return request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },
  patch<T>(endpoint: string, body?: any, options?: FetchOptions): Promise<T> {
    return request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  },
  delete<T>(endpoint: string, options?: FetchOptions): Promise<T> {
    return request<T>(endpoint, { ...options, method: "DELETE" });
  },
};
