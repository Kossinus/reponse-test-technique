import type { AuthResult, AuthUser } from "@/types/auth";

/**
 * Règles d'authentification (spécification frontend-gallery.md) :
 * - muser1/mpassword1 → succès
 * - muser2/mpassword2 → succès
 * - muser3/mpassword3 → "Ce compte a été bloqué."
 * - Toute autre combinaison → "Informations de connexion invalides"
 */
const CREDENTIALS: Record<string, { password: string; blocked?: boolean }> = {
  muser1: { password: "mpassword1" },
  muser2: { password: "mpassword2" },
  muser3: { password: "mpassword3", blocked: true },
};

export function validateCredentials(
  username: string,
  password: string
): AuthResult {
  const trimmedUsername = username.trim();
  const entry = CREDENTIALS[trimmedUsername];

  if (!entry) {
    return {
      success: false,
      errorMessage: "Informations de connexion invalides",
    };
  }

  if (entry.blocked) {
    return {
      success: false,
      errorMessage: "Ce compte a été bloqué.",
    };
  }

  if (entry.password !== password) {
    return {
      success: false,
      errorMessage: "Informations de connexion invalides",
    };
  }

  const user: AuthUser = { username: trimmedUsername };
  return { success: true, user };
}
