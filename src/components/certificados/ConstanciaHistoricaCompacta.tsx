// src/components/certificados/ConstanciaHistoricaCompacta.tsx
"use client";

import React, { useEffect, useState } from "react";
import {
    ShieldCheck,
    ShieldAlert,
    Printer,
    Copy,
    Check,
    Calendar,
    Clock,
    UserCheck,
    Award,
    Hash,
    BadgeCheck,
    AlertTriangle,
} from "lucide-react";

export interface ConstanciaHistoricaProps {
    empresa: {
        nombre: string;
        subtitulo: string;
        razonSocial?: string | null;
        ruc?: string | null;
        logoUrl?: string | null;
        firmaDirectorUrl?: string | null;
        iso?: string | null;
    };
    certificado: {
        codigoUnico: string;
        nombreCompletoTitular: string;
        dniTitular: string;
        nombreProgramaImpreso: string;
        categoriaEvento: string;
        docenteNombre: string;
        horasAcademicas: number;
        tipoHoras: string;
        fechaInicioTexto: string | null;
        fechaFinTexto: string | null;
        anulado: boolean;
        esMigradoExcel: boolean;
    };
}

export default function ConstanciaHistoricaCompacta({
    empresa,
    certificado,
}: ConstanciaHistoricaProps) {
    const [copiado, setCopiado] = useState(false);
    const [urlVerificacion, setUrlVerificacion] = useState("");
    const [errorQr, setErrorQr] = useState(false);
    const [errorLogo, setErrorLogo] = useState(false);
    const [errorFirma, setErrorFirma] = useState(false);

    useEffect(() => {
        const baseConfigurada = (process.env.NEXT_PUBLIC_SITE_URL || "")
            .trim()
            .replace(/\/+$/, "");
        const baseFinal = baseConfigurada || window.location.origin;

        setUrlVerificacion(
            `${baseFinal}/diplomas-verificacion?codigo=${encodeURIComponent(
                certificado.codigoUnico
            )}`
        );
    }, [certificado.codigoUnico]);

    const esLocalhost = urlVerificacion.includes("localhost");

    const copiarEnlace = async () => {
        if (!urlVerificacion) return;
        try {
            await navigator.clipboard.writeText(urlVerificacion);
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
        } catch {
            // Fallback silencioso
        }
    };

    const qrUrl = urlVerificacion
        ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=4&data=${encodeURIComponent(
            urlVerificacion
        )}`
        : "";

    const periodoTexto =
        certificado.fechaInicioTexto && certificado.fechaFinTexto
            ? `Del ${certificado.fechaInicioTexto} al ${certificado.fechaFinTexto}`
            : certificado.fechaFinTexto ||
            certificado.fechaInicioTexto ||
            "Periodo histórico registrado";

    return (
        <div className="mx-auto max-w-3xl space-y-4">
            {/* Aviso solo para desarrollo si aún no se configuró NEXT_PUBLIC_SITE_URL */}
            {esLocalhost && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 print:hidden">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                        El QR está apuntando a <strong>localhost</strong> porque aún falta{" "}
                        <code className="rounded bg-amber-100 px-1 font-mono font-bold">
                            NEXT_PUBLIC_SITE_URL
                        </code>{" "}
                        en tu <code className="font-mono">.env</code>. Agrega tu dominio
                        real antes de imprimir o entregar certificados.
                    </span>
                </div>
            )}

            {/* Barra de acciones (se oculta al imprimir) */}
            <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                    {certificado.anulado ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-red-700">
                            <ShieldAlert className="h-4 w-4" />
                            <span>Registro Anulado</span>
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
                            <ShieldCheck className="h-4 w-4" />
                            <span>Certificado Oficial Verificado</span>
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={copiarEnlace}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
                    >
                        {copiado ? (
                            <>
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Enlace copiado</span>
                            </>
                        ) : (
                            <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copiar enlace</span>
                            </>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-extrabold text-white hover:bg-zinc-800"
                    >
                        <Printer className="h-3.5 w-3.5 text-amber-400" />
                        <span>Imprimir / Guardar PDF</span>
                    </button>
                </div>
            </div>

            {/* FICHA OFICIAL COMPACTA DE VALIDACIÓN */}
            <article className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xl print:shadow-none print:border-zinc-400">
                {/* Franja superior institucional con logo */}
                <div
                    className={`px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4 ${certificado.anulado ? "bg-red-900" : "bg-zinc-950"
                        }`}
                >
                    <div className="flex items-center gap-3.5 min-w-0">
                        {empresa.logoUrl && !errorLogo ? (
                            <div className="flex h-12 items-center justify-center rounded-xl bg-white px-2.5 py-1 shadow-sm shrink-0">
                                <img
                                    src={empresa.logoUrl}
                                    alt={empresa.nombre}
                                    onError={() => setErrorLogo(true)}
                                    className="h-9 w-auto max-w-[130px] object-contain"
                                />
                            </div>
                        ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-zinc-950">
                                <Award className="h-6 w-6" />
                            </div>
                        )}

                        <div className="min-w-0">
                            <div className="truncate text-sm sm:text-base font-extrabold tracking-tight">
                                {empresa.nombre}
                            </div>
                            <div className="truncate text-[11px] text-zinc-300">
                                {empresa.razonSocial || empresa.subtitulo}
                                {empresa.ruc ? ` • RUC ${empresa.ruc}` : ""}
                            </div>
                        </div>
                    </div>

                    <div className="text-right">
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wide ${certificado.anulado
                                    ? "bg-red-500 text-white"
                                    : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                                }`}
                        >
                            {certificado.anulado ? (
                                <>
                                    <ShieldAlert className="h-3.5 w-3.5" />
                                    <span>ANULADO</span>
                                </>
                            ) : (
                                <>
                                    <BadgeCheck className="h-4 w-4" />
                                    <span>VÁLIDO Y AUTÉNTICO</span>
                                </>
                            )}
                        </span>
                        {empresa.iso && (
                            <div className="mt-1 text-[10px] font-semibold text-zinc-400">
                                Gestión de Calidad {empresa.iso}
                            </div>
                        )}
                    </div>
                </div>

                {/* Sello de confirmación institucional */}
                {!certificado.anulado && (
                    <div className="flex items-center gap-2.5 border-b border-emerald-100 bg-emerald-50/80 px-6 py-3 text-xs text-emerald-950">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>
                            <strong>{empresa.nombre}</strong> certifica oficialmente que el
                            titular registrado a continuación{" "}
                            <strong>estudió y culminó satisfactoriamente</strong> este
                            programa en nuestra institución.
                        </span>
                    </div>
                )}

                {/* Cuerpo compacto */}
                <div className="p-6 sm:p-8 space-y-6">
                    {/* Titular y DNI */}
                    <div className="border-b border-zinc-100 pb-5 space-y-2">
                        <div className="text-[11px] font-extrabold uppercase tracking-widest text-amber-600">
                            Validación de Egresado • {certificado.categoriaEvento}
                        </div>

                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-950">
                            {certificado.nombreCompletoTitular}
                        </h1>

                        <div className="inline-flex items-center gap-2 rounded-lg bg-zinc-100 px-3 py-1 text-xs font-bold text-zinc-700">
                            <span>DNI / Documento:</span>
                            <span className="font-mono font-extrabold text-zinc-950">
                                {certificado.dniTitular}
                            </span>
                        </div>
                    </div>

                    {/* Programa cursado */}
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-5 space-y-1.5">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500">
                            Programa Académico Acreditado:
                        </div>
                        <h2 className="text-base sm:text-lg font-extrabold text-zinc-950 leading-snug">
                            {certificado.nombreProgramaImpreso}
                        </h2>
                    </div>

                    {/* Datos verificados */}
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-amber-400">
                                <Clock className="h-4 w-4" />
                            </div>
                            <div>
                                <div className="text-[10px] font-bold uppercase text-zinc-500">
                                    Duración Acreditada
                                </div>
                                <div className="text-sm font-extrabold text-zinc-950">
                                    {certificado.horasAcademicas} horas {certificado.tipoHoras}
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-amber-400">
                                <Calendar className="h-4 w-4" />
                            </div>
                            <div>
                                <div className="text-[10px] font-bold uppercase text-zinc-500">
                                    Periodo de Ejecución
                                </div>
                                <div className="text-sm font-extrabold text-zinc-950">
                                    {periodoTexto}
                                </div>
                            </div>
                        </div>

                        {certificado.docenteNombre && (
                            <div className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-amber-400">
                                    <UserCheck className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-[10px] font-bold uppercase text-zinc-500">
                                        Docente / Especialista
                                    </div>
                                    <div className="text-xs font-extrabold text-zinc-950 leading-snug">
                                        {certificado.docenteNombre}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-amber-400">
                                <Hash className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase text-zinc-500">
                                    Código Único de Registro
                                </div>
                                <div className="font-mono text-sm font-extrabold text-zinc-950 truncate">
                                    {certificado.codigoUnico}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Firma + QR que redirige a /diplomas-verificacion?codigo=... */}
                    <div className="flex flex-wrap items-center justify-between gap-6 border-t border-zinc-200 pt-5">
                        <div className="space-y-1.5 max-w-md">
                            {empresa.firmaDirectorUrl && !errorFirma && (
                                <img
                                    src={empresa.firmaDirectorUrl}
                                    alt="Firma institucional"
                                    onError={() => setErrorFirma(true)}
                                    className="h-12 w-auto object-contain"
                                />
                            )}
                            <div className="h-px w-44 bg-zinc-300" />
                            <div className="text-xs font-extrabold text-zinc-900">
                                Dirección Académica — {empresa.nombre}
                            </div>
                            <p className="text-[11px] text-zinc-500 leading-relaxed">
                                Escanea el código QR para verificar en línea la autenticidad de
                                este registro con el código{" "}
                                <strong className="font-mono text-zinc-800">
                                    {certificado.codigoUnico}
                                </strong>
                                .
                            </p>
                        </div>

                        {qrUrl && !errorQr && (
                            <div className="flex flex-col items-center rounded-2xl border border-zinc-200 bg-zinc-50 p-2.5">
                                <img
                                    src={qrUrl}
                                    alt={`QR ${certificado.codigoUnico}`}
                                    onError={() => setErrorQr(true)}
                                    className="h-28 w-28 rounded-lg bg-white p-1"
                                />
                                <span className="mt-1.5 text-[10px] font-mono font-bold text-zinc-600">
                                    Escanea para validar
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            </article>
        </div>
    );
}