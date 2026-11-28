import apiClient from '../../client';
import { ApiResponse, RequestConfig } from '../../types';
import { extractValidationErrors } from '../../utils/validationErrorTransformer';

export interface ProfileRole {
  code: string | null;
  name: string | null;
}

export interface Profile {
  name: string;
  email: string;
  role: ProfileRole;
}

export interface ProfileEmailUpdateRequest {
  profile: {
    email: string;
  };
  [key: string]: unknown;
}

export interface ProfilePasswordUpdateRequest {
  profile: {
    current_password: string;
    password: string;
    password_confirmation: string;
  };
  [key: string]: unknown;
}

export interface ProfileValidationError {
  profile?: {
    email?: string[];
    current_password?: string[];
    password?: string[];
    password_confirmation?: string[];
  };
  [key: string]: unknown;
}

export type ProfileUpdateResponse = unknown;

export type ProfileUpdateApiResponse =
  | ApiResponse<ProfileUpdateResponse>
  | {
      errors?: ProfileValidationError;
    };

type ProfileRaw = {
  name?: string;
  email?: string;
  role?: {
    code?: string | null;
    name?: string | null;
  } | null;
};

type ProfileEnvelope =
  | ProfileRaw
  | {
      data?: ProfileRaw;
    };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const pickString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.length > 0 ? value : undefined;

export const extractProfile = (value: unknown): Profile | null => {
  const raw = isObject(value) && isObject(value.data) ? value.data : value;

  if (!isObject(raw)) {
    return null;
  }

  const name = pickString(raw.name);
  const email = pickString(raw.email);

  if (!name || !email) {
    return null;
  }

  const role = isObject(raw.role) ? raw.role : null;

  return {
    name,
    email,
    role: {
      code: pickString(role?.code) ?? null,
      name: pickString(role?.name) ?? null,
    },
  };
};

const toUpdateApiResponse = (
  response: ApiResponse<ProfileUpdateResponse>
): ProfileUpdateApiResponse => {
  if (!response.success && response.validationErrors) {
    const errors = extractValidationErrors(response);
    // フィールド単位のエラーがある場合のみ errors 形式で返す。
    // メッセージのみの422（例: 現在のパスワード相違）は ApiResponse のまま返し、
    // error.message を画面側で表示できるようにする。
    if (errors && Object.keys(errors).length > 0) {
      return { errors: errors as ProfileValidationError };
    }
  }

  return response;
};

export class ProfileService {
  static async show(
    config?: RequestConfig
  ): Promise<ApiResponse<ProfileEnvelope>> {
    return apiClient.get('/profile', config);
  }

  static async updateEmail(
    request: ProfileEmailUpdateRequest,
    config?: RequestConfig
  ): Promise<ProfileUpdateApiResponse> {
    const response = await apiClient.put('/profile/email', request, config);

    return toUpdateApiResponse(response);
  }

  static async updatePassword(
    request: ProfilePasswordUpdateRequest,
    config?: RequestConfig
  ): Promise<ProfileUpdateApiResponse> {
    const response = await apiClient.put('/profile/password', request, config);

    return toUpdateApiResponse(response);
  }
}
