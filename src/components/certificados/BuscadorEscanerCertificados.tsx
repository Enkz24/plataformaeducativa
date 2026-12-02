// src/components/certificados/BuscadorEscanerCertificados.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import {
    Search,
    QrCode,
    Camera,
    X,
    AlertCircle,
    Loader2,
} from "lucide-react";

interface Props {
    valorInicial?: string;
}

function extraerCodigoDeQr(lectura: string): string {
    const limpio = lectura.trim();
    try {
        const url = new URL(limpio);
        const paramCodigo =
            url.searchParams.get("codigo") || url.searchParams.get("q");
        if (paramCodigo) return paramCodigo.trim();

        const partes = url.pathname.split("/").filter(Boolean);
        const idxVerificar = partes.findIndex(
            (p) => p.toLowerCase() === "verificar"
        );
        if (idxVerificar !== -1 && partes[idxVerificar + 1]) {
            return decodeURIComponent(partes[idxVerificar + 1]).trim();
        }
    } catch {
        // No era URL, es un código directo
    }
    return limpio;
}

export default function BuscadorEscanerCertificados({
    valorInicial = "",
}: Props) {
    const router = useRouter();
    const [consulta, setConsulta] = useState(valorInicial);
    const [escaneando, setEscaneando] = useState(false);
    const [iniciandoCamara, setIniciandoCamara] = useState(false);
    const [errorCamara, setErrorCamara] = useState<string | null>(null);

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number | null>(null);

    useEffect(() => {
        setConsulta(valorInicial);
    }, [valorInicial]);

    const detenerCamara = () => {
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setEscaneando(false);
        setIniciandoCamara(false);
    };

    useEffect(() => {
        return () => {
            detenerCamara();
        };
    }, []);

    const iniciarEscaneo = async () => {
        setErrorCamara(null);
        setIniciandoCamara(true);
        setEscaneando(true);

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            setErrorCamara(
                "Tu navegador bloqueó el acceso a la cámara. En celulares la cámara requiere HTTPS."
            );
            setIniciandoCamara(false);
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: "environment" } },
                audio: false,
            });

            streamRef.current = stream;

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.setAttribute("playsinline", "true");
                await videoRef.current.play();
            }

            setIniciandoCamara(false);

            const escanearFrame = () => {
                const video = videoRef.current;
                const canvas = canvasRef.current;

                if (
                    video &&
                    canvas &&
                    video.readyState === video.HAVE_ENOUGH_DATA &&
                    video.videoWidth > 0
                ) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const ctx = canvas.getContext("2d", { willReadFrequently: true });
                    if (ctx) {
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                        const imageData = ctx.getImageData(
                            0,
                            0,
                            canvas.width,
                            canvas.height
                        );
                        const qr = jsQR(imageData.data, imageData.width, imageData.height, {
                            inversionAttempts: "dontInvert",
                        });

                        if (qr && qr.data) {
                            const codigoExtraido = extraerCodigoDeQr(qr.data);
                            detenerCamara();
                            setConsulta(codigoExtraido);
                            router.push(
                                `/diplomas-verificacion?codigo=${encodeURIComponent(
                                    codigoExtraido
                                )}`
                            );
                            return;
                        }
                    }
                }

                rafRef.current = requestAnimationFrame(escanearFrame);
            };

            rafRef.current = requestAnimationFrame(escanearFrame);
        } catch {
            setErrorCamara(
                "No se pudo abrir la cámara. Verifica los permisos del navegador o ingresa el código manualmente."
            );
            setIniciandoCamara(false);
        }
    };

    const manejarSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const limpio = consulta.trim();
        if (!limpio) return;
        router.push(`/diplomas-verificacion?codigo=${encodeURIComponent(limpio)}`);
    };

    return (
        <div className="mx-auto max-w-3xl space-y-4">
            <form
                onSubmit={manejarSubmit}
                className="flex flex-col sm:flex-row gap-2.5 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-lg"
            >
                <div className="relative flex-1">
                    <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                    <input
                        type="text"
                        value={consulta}
                        onChange={(e) => setConsulta(e.target.value)}
                        placeholder="Ingresa código (Ej: 25489-41647880), DNI o apellidos..."
                        className="w-full rounded-xl bg-zinc-50 py-3 pl-10 pr-4 text-sm font-semibold text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950"
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={escaneando ? detenerCamara : iniciarEscaneo}
                        className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-zinc-100 px-4 py-3 text-xs font-extrabold text-zinc-900 hover:bg-zinc-200 transition"
                    >
                        <QrCode className="h-4 w-4 text-zinc-950" />
                        <span>{escaneando ? "Cerrar Cámara" : "Escanear QR"}</span>
                    </button>

                    <button
                        type="submit"
                        className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-zinc-950 px-6 py-3 text-xs font-extrabold text-white hover:bg-zinc-800 transition"
                    >
                        <span>Verificar</span>
                    </button>
                </div>
            </form>

            {escaneando && (
                <div className="overflow-hidden rounded-3xl border-2 border-zinc-950 bg-zinc-950 text-white shadow-2xl">
                    <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
                        <div className="flex items-center gap-2 text-xs font-extrabold">
                            <Camera className="h-4 w-4 text-amber-400" />
                            <span>Apunta la cámara al código QR del certificado</span>
                        </div>
                        <button
                            type="button"
                            onClick={detenerCamara}
                            className="rounded-lg bg-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-700 hover:text-white"
                            aria-label="Cerrar escáner"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {errorCamara ? (
                        <div className="flex items-start gap-2.5 p-5 text-xs text-red-200 bg-red-950/40">
                            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
                            <span>{errorCamara}</span>
                        </div>
                    ) : (
                        <div className="relative aspect-[4/3] sm:aspect-video w-full bg-black flex items-center justify-center">
                            {iniciandoCamara && (
                                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/80 text-xs font-bold text-zinc-200">
                                    <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
                                    <span>Activando cámara...</span>
                                </div>
                            )}

                            <video
                                ref={videoRef}
                                muted
                                playsInline
                                className="h-full w-full object-cover"
                            />
                            <canvas ref={canvasRef} className="hidden" />

                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <div className="h-52 w-52 rounded-2xl border-2 border-amber-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}