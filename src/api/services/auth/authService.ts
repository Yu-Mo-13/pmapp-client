import apiClient from '../../client';
import { ApiResponse, RequestConfig } from '../../types';
import { extractValidationErrors } from '../../utils/validationErrorTransformer';

export interface LoginRequest {
  email: string;
  password: string;
  [key: string]: unknown;
}

export interface LoginResponse {
  access_token?: string;
  token?: string;
  top_page_url?: string;
}

export interface LoginStatusResponse {
  name: string;
  top_page_url?: string;
  role?: {
    code: string;
  } | null;
}

export type AppUserRole = 'admin' | 'general' | 'mobile';

export interface LoginValidationError {
  email?: string[];
  password?: string[];
  form?: string[];
  [key: string]: unknown;
}

export type LoginApiResponse =
  | ApiResponse<LoginResponse>
  | {
      errors?: LoginValidationError;
    };

export class AuthService {
  static async login(
    request: LoginRequest,
    config?: RequestConfig
  ): Promise<LoginApiResponse> {
    const response = await apiClient.post<LoginResponse>(
      '/login',
      request,
      config
    );

    // バリデーションエラーがある場合は変換して返す
    if (!response.success && response.validationErrors) {
      const errors = extractValidationErrors(response);
      if (errors && Object.keys(errors).length > 0) {
        return { errors: errors as LoginValidationError };
      }
    }

    return response;
  }

  static async loginStatus(
    config?: RequestConfig
  ): Promise<ApiResponse<LoginStatusResponse>> {
    return apiClient.get<LoginStatusResponse>('/login/status', config);
  }

  static async logout(): Promise<ApiResponse<void>> {
    return apiClient.post<void>('/logout');
  }
}

const ROLE_PATTERNS: Array<{
  role: AppUserRole;
  patterns: RegExp[];
}> = [
  {
    role: 'admin',
    patterns: [/^admin$/, /^administrator$/, /^システム管理者$/],
  },
  {
    role: 'general',
    patterns: [/^web_user$/, /^general$/, /^general[_\s-]?user$/, /^web一般ユーザー$/],
  },
  {
    role: 'mobile',
    patterns: [/^mobile_user$/, /^mobile$/, /^mobile[_\s-]?user$/, /^mobile一般ユーザー$/],
  },
];

const normalizeRoleText = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, '_');

const normalizeUserRole = (value: unknown): AppUserRole | null => {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = normalizeRoleText(value);
  const matchedRole = ROLE_PATTERNS.find(({ patterns }) =>
    patterns.some((pattern) => pattern.test(normalized))
  );

  return matchedRole?.role ?? null;
};

export const extractUserRole = (value: unknown): AppUserRole | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const obj = value as Record<string, unknown>;
  const roleCode =
    typeof obj.role === 'object' && obj.role !== null
      ? (obj.role as Record<string, unknown>).code
      : undefined;

  return normalizeUserRole(roleCode);
};

export const extractUserName = (value: unknown): string | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const obj = value as Record<string, unknown>;
  const candidates = [obj.name, obj.user_name, obj.username, obj.userName];
  const found = candidates.find(
    (candidate): candidate is string =>
      typeof candidate === 'string' && candidate.trim().length > 0
  );
  if (found) {
    return found;
  }

  const user = obj.user;
  if (user && typeof user === 'object') {
    const userRecord = user as Record<string, unknown>;
    const userName = [
      userRecord.name,
      userRecord.user_name,
      userRecord.username,
      userRecord.userName,
    ].find(
      (candidate): candidate is string =>
        typeof candidate === 'string' && candidate.trim().length > 0
    );
    if (userName) {
      return userName;
    }
  }

  return extractUserName(obj.data);
};

export const extractTopPageUrl = (value: unknown): string | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const obj = value as Record<string, unknown>;
  const candidates = [obj.top_page_url, obj.topPageUrl, obj.top_page_path];
  const found = candidates.find(
    (candidate): candidate is string =>
      typeof candidate === 'string' && candidate.startsWith('/')
  );
  if (found) {
    return found;
  }

  return extractTopPageUrl(obj.data);
};

const decodeBase64Url = (value: string): string | null => {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);

    if (typeof atob === 'function') {
      return decodeURIComponent(
        Array.from(atob(padded))
          .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
          .join('')
      );
    }

    if (typeof Buffer !== 'undefined') {
      return Buffer.from(padded, 'base64').toString('utf-8');
    }
  } catch {
    return null;
  }

  return null;
};

export const extractUserNameFromToken = (token: string): string | null => {
  if (!token) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length < 2) {
    return null;
  }

  const payloadText = decodeBase64Url(parts[1]);
  if (!payloadText) {
    return null;
  }

  try {
    const payload = JSON.parse(payloadText) as Record<string, unknown>;
    const userName = extractUserName(payload);
    if (userName) {
      return userName;
    }

    const fallback = [payload.preferred_username, payload.email, payload.sub].find(
      (candidate): candidate is string =>
        typeof candidate === 'string' && candidate.trim().length > 0
    );
    return fallback ?? null;
  } catch {
    return null;
  }
};
