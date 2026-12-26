let cachedToken: string | null = null;
let tokenExpiresAt = 0;

export async function getOAuthToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const tokenUrl = process.env.OAUTH_TOKEN_URL;
  const clientId = process.env.OAUTH_CLIENT_ID;
  const clientSecret = process.env.OAUTH_CLIENT_SECRET;

  if (!tokenUrl || !clientId || !clientSecret) {
    return process.env.USER_A_TOKEN || 'token-user-a';
  }

  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
      scope: process.env.OAUTH_SCOPE || '',
    }),
  });

  if (!res.ok) {
    throw new Error(`OAuth2 token request failed (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in?: number };
  cachedToken = data.access_token;
  // Refresh 60 seconds early to avoid mid-test expiry
  tokenExpiresAt = Date.now() + ((data.expires_in ?? 3600) - 60) * 1000;
  return cachedToken;
}

export function getAuthHeaders(tokenKey: string): Record<string, string> {
  const fallbacks: Record<string, string> = {
    USER_A_TOKEN: 'token-user-a',
    USER_B_TOKEN: 'token-user-b',
    READONLY_TOKEN: 'token-readonly',
  };
  const token = process.env[tokenKey] || fallbacks[tokenKey] || '';
  return { Authorization: `Bearer ${token}` };
}