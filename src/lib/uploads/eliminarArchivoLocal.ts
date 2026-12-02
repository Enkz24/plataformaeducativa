// src/lib/upload/eliminarArchivoLocal.ts
import { unlink } from "fs/promises";
import path from "path";

export async function eliminarArchivoLocal(
    url?: string | null
): Promise<boolean> {
    if (!url) return false;

    const limpia = url.trim();
    let rutaRelativa = "";

    if (limpia.startsWith("/api/upload/")) {
        rutaRelativa = limpia.replace("/api/upload/", "");
    } else if (limpia.startsWith("/api/uploads/")) {
        rutaRelativa = limpia.replace("/api/uploads/", "");
    } else if (limpia.startsWith("/uploads/")) {
        rutaRelativa = limpia.replace("/uploads/", "");
    } else {
        return false;
    }

    const segmentos = rutaRelativa
        .split("/")
        .map((s) => decodeURIComponent(s))
        .filter((s) => s && !s.includes("..") && !s.includes("\\"));

    if (segmentos.length === 0) return false;

    const rutaAbsoluta = path.join(
        process.cwd(),
        "public",
        "uploads",
        ...segmentos
    );

    try {
        await unlink(rutaAbsoluta);
        return true;
    } catch {
        return false;
    }
}