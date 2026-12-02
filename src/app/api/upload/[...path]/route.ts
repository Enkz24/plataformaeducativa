// src/app/api/upload/[...path]/route.ts
import { NextResponse } from "next/server";
import { open, readFile, stat } from "fs/promises";
import path from "path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME_TYPES: Record<string, string> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".ogg": "video/ogg",
    ".pdf": "application/pdf",
    ".pptx":
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".ppt": "application/vnd.ms-powerpoint",
    ".txt": "text/plain; charset=utf-8",
};

export async function GET(
    request: Request,
    { params }: { params: { path: string[] } }
) {
    try {
        const segmentos = (params.path || [])
            .map((s) => decodeURIComponent(s))
            .filter((s) => s && !s.includes("..") && !s.includes("\\"));

        const rutaArchivo = path.join(
            process.cwd(),
            "public",
            "uploads",
            ...segmentos
        );

        const info = await stat(rutaArchivo);
        const fileSize = info.size;
        const ext = path.extname(rutaArchivo).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";

        // Respuesta 206 Partial Content obligatoria para streaming de video MP4/WebM
        const range = request.headers.get("range");
        if (range) {
            const match = range.match(/bytes=(\d*)-(\d*)/);
            const start = match?.[1] ? parseInt(match[1], 10) : 0;
            const CHUNK_MAX = 2 * 1024 * 1024; // 2 MB por bloque
            const requestedEnd = match?.[2]
                ? parseInt(match[2], 10)
                : Math.min(start + CHUNK_MAX - 1, fileSize - 1);
            const end = Math.min(requestedEnd, fileSize - 1);

            if (start >= fileSize || start > end) {
                return new NextResponse(null, {
                    status: 416,
                    headers: { "Content-Range": `bytes */${fileSize}` },
                });
            }

            const chunkSize = end - start + 1;
            const buffer = Buffer.alloc(chunkSize);
            const handle = await open(rutaArchivo, "r");
            try {
                await handle.read(buffer, 0, chunkSize, start);
            } finally {
                await handle.close();
            }

            return new NextResponse(buffer, {
                status: 206,
                headers: {
                    "Content-Range": `bytes ${start}-${end}/${fileSize}`,
                    "Accept-Ranges": "bytes",
                    "Content-Length": String(chunkSize),
                    "Content-Type": contentType,
                    "Cache-Control": "public, max-age=3600",
                },
            });
        }

        const archivo = await readFile(rutaArchivo);
        return new NextResponse(archivo, {
            status: 200,
            headers: {
                "Content-Type": contentType,
                "Content-Length": String(fileSize),
                "Accept-Ranges": "bytes",
                "Cache-Control": "public, max-age=3600",
            },
        });
    } catch {
        return NextResponse.json(
            { error: "Archivo no encontrado" },
            { status: 404 }
        );
    }
}