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

export function publicAdminDataError(
  error: unknown,
  fallback: string,
): { status: number; message: string } {
  if (!(error instanceof BackendAuthError)) {
    return { status: 500, message: fallback };
  }
  switch (error.status) {
    case 0:
      return { status: 503, message: "Le serveur est momentanément inaccessible." };
    case 400:
      return { status: 400, message: "Les données envoyées sont invalides." };
    case 401:
      return { status: 401, message: "Votre session n’est plus valide." };
    case 403:
      return { status: 403, message: "Ce compte n’est pas autorisé." };
    case 404:
      return { status: 404, message: "La livraison ou le livreur est introuvable." };
    case 409:
      return {
        status: 409,
        message:
          "Cette affectation n’est plus possible. Actualisez les données et réessayez.",
      };
    default:
      return { status: 500, message: fallback };
  }
}
