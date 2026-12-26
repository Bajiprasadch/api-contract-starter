const DEFAULT_TOKENS = {
  USER_A_TOKEN: 'token-user-a',
  USER_B_TOKEN: 'token-user-b',
  READONLY_TOKEN: 'token-readonly',
} as const;

export function getAuthHeaders(tokenKey: keyof typeof DEFAULT_TOKENS) {
  const token = process.env[tokenKey] || DEFAULT_TOKENS[tokenKey];
  return { Authorization: `Bearer ${token}` };
}