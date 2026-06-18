import { httpAuth } from '../http';
import {
  LoginRequest,
  LoginResponse
} from './auth.types';

/**
 * POST /api/Autenticacao/LogIn
 * Autentica o usuário e retorna token + refreshToken.
 */
export async function login(data: LoginRequest): Promise<LoginResponse> {
  return httpAuth<LoginResponse>('/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}