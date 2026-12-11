import { bffFetch } from './client'
import type { AuthResponse } from './types'

export async function registro(email: string, senha: string): Promise<AuthResponse> {
  return bffFetch<AuthResponse>('/auth/registro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha }),
  })
}

export async function login(email: string, senha: string): Promise<AuthResponse> {
  return bffFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha }),
  })
}
