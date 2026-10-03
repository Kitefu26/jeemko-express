import { AdminAccessError } from "@/lib/auth/admin-auth-service";
import { BackendAuthError } from "@/lib/auth/auth-backend";

export function publicAuthError(
  error: unknown,
  context: "login" | "session" | "logout",
): { status: number; message: string } {
  if (error instanceof AdminAccessError) {
    return { status: error.status, message: error.message };
  }
  if (error instanceof BackendAuthError) {
    if (error.status === 0) {
      return { status: 503, message: "Le serveur est momentanément inaccessible." };
    }
    if (error.status === 400 || error.status === 401) {
      return {
        status: 401,
        message:
          context === "login"
            ? "Téléphone ou mot de passe incorrect."
            : "Votre session n’est plus valide.",
      };
    }
    if (error.status === 403) {
      return { status: 403, message: "Ce compte n’est pas autorisé." };
    }
  }
  return { status: 500, message: "Une erreur inattendue est survenue." };
}
