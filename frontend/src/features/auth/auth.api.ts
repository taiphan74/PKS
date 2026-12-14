import { apiRequest } from '@/lib/api';
import type { AuthPayload, SuccessEnvelope, User } from '@/lib/types';

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
}

export async function loginRequest(input: LoginInput): Promise<AuthPayload> {
  const res = await apiRequest<SuccessEnvelope<AuthPayload>>('/auth/login', {
    method: 'POST',
    body: input,
    auth: false,
    skipUnauthorizedRedirect: true,
  });
  return res.data;
}

export async function registerRequest(input: RegisterInput): Promise<AuthPayload> {
  const res = await apiRequest<SuccessEnvelope<AuthPayload>>('/auth/register', {
    method: 'POST',
    body: input,
    auth: false,
    skipUnauthorizedRedirect: true,
  });
  return res.data;
}

export async function fetchMeRequest(): Promise<User> {
  const res = await apiRequest<SuccessEnvelope<User>>('/auth/me', {
    method: 'GET',
  });
  return res.data;
}
