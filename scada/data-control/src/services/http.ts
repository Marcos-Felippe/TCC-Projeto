// ============================================
// HTTP HELPERS
// ============================================

/**
 * HTTP para a API de Autenticação.
 * Usa VITE_AUTH_BASE_URL
 */
export async function httpAuth<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`http://localhost:3000${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    let errorBody: any;
    try {
      errorBody = await response.json();
    } catch (_e) {
      errorBody = null;
    }
    const message = errorBody?.message || errorBody?.erros?.[0] || `Erro HTTP: ${response.status}`;
    throw new Error(message);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : ({} as T);
}
