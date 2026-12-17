export const STUDIO_AUTH_COOKIE = "studio_access_token";

export function getConfiguredStudioPassword(): string {
  return (process.env.STUDIO_ACCESS_PASSWORD || "").trim();
}

export async function computeStudioAuthToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`ai-game-studio-lock-v1:${password}`);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}
