// src/app/diplomas-verificacion/page.tsx
import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import BotonesFlotantesAyuda from "@/components/home/BotonesFlotantesAyuda";
import BuscadorEscanerCertificados from "@/components/certificados/BuscadorEscanerCertificados";
import ConstanciaHistoricaCompacta from "@/components/certificados/ConstanciaHistoricaCompacta";
import {
    ShieldCheck,
    ShieldAlert,
    Award,
    ArrowRight,
    Calendar,
    Clock,
} from "lucide-react";

export const dynamic = "force-dynamic";

function normalizarMedia(url?: string | null): string | null {
    if (!url) return null;
    const limpia = url.trim();
    if (!limpia) return null;
    if (limpia.startsWith("/uploads/")) {
        return limpia.replace("/uploads/", "/api/upload/");
    }
    return limpia;
}

function formatearFechaCorta(fecha?: Date | null): string | null {
    if (!fecha) return null;
    const d = new Date(fecha);
    if (isNaN(d.getTime())) return null;
    const dia = String(d.getUTCDate()).padStart(2, "0");
    const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
    const anio = d.getUTCFullYear();
    return `${dia}/${mes}/${anio}`;
}

export default async function DiplomasVerificacionPage({
    searchParams,
}: {
    searchParams: { codigo?: string; q?: string };
}) {
    const termino = (searchParams?.codigo || searchParams?.q || "").trim();

    const [{ configSitio }, configCompleta] = await Promise.all([
        cargarDatosPublicosSitio(),
        prisma.configuracionSitio.findUnique({ where: { clave: "PRINCIPAL" } }),
    ]);

    let certificadoExacto: any = null;
    let resultadosMultiples: any[] = [];

    if (termino) {
        // 1. Intenta coincidencia exacta por Código o QR
        certificadoExacto = await prisma.certificado.findFirst({
            where: {
                OR: [
                    { codigoUnico: { equals: termino, mode: "insensitive" } },
                    { codigoVerificacionQR: { equals: termino, mode: "insensitive" } },
                ],
            },
        });

        // 2. Si no fue código exacto, busca por DNI o por Nombre completo
        if (!certificadoExacto) {
            const encontrados = await prisma.certificado.findMany({
                where: {
                    OR: [
                        { dniTitular: { equals: termino, mode: "insensitive" } },
                        { codigoUnico: { contains: termino, mode: "insensitive" } },
                        { nombreCompletoTitular: { contains: termino, mode: "insensitive" } },
                    ],
                },
                orderBy: { fechaTerminoCurso: "desc" },
                take: 30,
            });

            if (encontrados.length === 1) {
                certificadoExacto = encontrados[0];
            } else {
                resultadosMultiples = encontrados;
            }
        }
    }

    const empresaData = {
        nombre: configCompleta?.nombreEmpresa || configSitio.nombreEmpresa,
        subtitulo: configCompleta?.subtituloEmpresa || configSitio.subtituloEmpresa,
        razonSocial: configCompleta?.razonSocial || null,
        ruc: configCompleta?.rucEmpresa || null,
        logoUrl:
            normalizarMedia(configCompleta?.logoUrl) || configSitio.logoUrl || null,
        firmaDirectorUrl: normalizarMedia(configCompleta?.firmaDirectorUrl),
        iso: configCompleta?.codigoCertificacionIsoDefault || null,
    };

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950 pb-16 md:pb-0">
            <div className="print:hidden">
                <HeaderPublico
                    nombreEmpresa={empresaData.nombre}
                    subtituloEmpresa={empresaData.subtitulo}
                    logoUrl={empresaData.logoUrl}
                />
            </div>

            {/* Cabecera de la pestaña de verificación (se oculta al imprimir PDF) */}
            <section className="bg-zinc-950 text-white py-12 px-4 sm:px-6 lg:px-8 print:hidden">
                <div className="mx-auto max-w-4xl text-center space-y-4">
                    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3.5 py-1 text-xs font-extrabold text-emerald-300">
                        <ShieldCheck className="h-4 w-4" />
                        <span>SISTEMA OFICIAL DE VALIDACIÓN QR</span>
                    </span>

                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                        Verificación de Certificados y Diplomas
                    </h1>

                    <p className="mx-auto max-w-2xl text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        Valida en línea la autenticidad de certificados emitidos por{" "}
                        <strong>{empresaData.nombre}</strong> escaneando el código QR con tu
                        cámara o ingresando el código de registro o DNI del egresado.
                    </p>

                    <div className="pt-2">
                        <BuscadorEscanerCertificados valorInicial={termino} />
                    </div>
                </div>
            </section>

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8 print:p-0">
                {/* CASO 1: Certificado exacto encontrado -> Ficha oficial con Logo y QR */}
                {certificadoExacto && (
                    <ConstanciaHistoricaCompacta
                        empresa={empresaData}
                        certificado={{
                            codigoUnico: certificadoExacto.codigoUnico,
                            nombreCompletoTitular: certificadoExacto.nombreCompletoTitular,
                            dniTitular: certificadoExacto.dniTitular,
                            nombreProgramaImpreso: certificadoExacto.nombreProgramaImpreso,
                            categoriaEvento:
                                (certificadoExacto.detalleModulosYNotasReverso as any)
                                    ?.categoriaOriginal ||
                                certificadoExacto.temporadaNombreImpreso ||
                                "Curso de Especialización",
                            docenteNombre:
                                (certificadoExacto.detalleModulosYNotasReverso as any)
                                    ?.docenteOriginal ||
                                String(certificadoExacto.seccionNombreImpreso || "")
                                    .replace(/^Docente:\s*/i, "")
                                    .trim(),
                            horasAcademicas: certificadoExacto.horasAcademicas,
                            tipoHoras:
                                (certificadoExacto.detalleModulosYNotasReverso as any)
                                    ?.tipoHorasOriginal || "Lectivas",
                            fechaInicioTexto: formatearFechaCorta(
                                certificadoExacto.fechaInicioCurso
                            ),
                            fechaFinTexto: formatearFechaCorta(
                                certificadoExacto.fechaTerminoCurso
                            ),
                            anulado: certificadoExacto.anulado,
                            esMigradoExcel: certificadoExacto.esMigradoExcel,
                        }}
                    />
                )}

                {/* CASO 2: Múltiples certificados encontrados (búsqueda por DNI o Nombre) */}
                {!certificadoExacto && resultadosMultiples.length > 0 && (
                    <div className="mx-auto max-w-4xl space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-base font-extrabold text-zinc-950">
                                Se encontraron {resultadosMultiples.length} registros para «
                                {termino}»
                            </h2>
                            <span className="text-xs text-zinc-500">
                                Selecciona uno para ver su constancia oficial y QR
                            </span>
                        </div>

                        <div className="grid gap-3">
                            {resultadosMultiples.map((c) => {
                                const detalle = (c.detalleModulosYNotasReverso as any) || {};
                                return (
                                    <Link
                                        key={c.id}
                                        href={`/diplomas-verificacion?codigo=${encodeURIComponent(
                                            c.codigoUnico
                                        )}`}
                                        className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm hover:border-zinc-950 hover:shadow-md transition"
                                    >
                                        <div className="space-y-1 flex-1 min-w-[240px]">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-400">
                                                    {c.codigoUnico}
                                                </span>
                                                <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-extrabold text-zinc-700">
                                                    {detalle.categoriaOriginal ||
                                                        c.temporadaNombreImpreso ||
                                                        "Certificado"}
                                                </span>
                                                {c.anulado && (
                                                    <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700">
                                                        ANULADO
                                                    </span>
                                                )}
                                            </div>

                                            <h3 className="text-sm font-extrabold text-zinc-950">
                                                {c.nombreProgramaImpreso}
                                            </h3>

                                            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                                                <span className="font-bold text-zinc-800">
                                                    {c.nombreCompletoTitular} (DNI: {c.dniTitular})
                                                </span>
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    {c.horasAcademicas} hrs
                                                </span>
                                                {c.fechaTerminoCurso && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Calendar className="h-3.5 w-3.5" />
                                                        {formatearFechaCorta(c.fechaTerminoCurso)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2 text-xs font-extrabold text-zinc-950 group-hover:bg-zinc-950 group-hover:text-white transition">
                                            <span>Ver constancia</span>
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </span>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* CASO 3: Se buscó algo y no existe */}
                {termino && !certificadoExacto && resultadosMultiples.length === 0 && (
                    <div className="mx-auto max-w-xl rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm space-y-3">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                            <ShieldAlert className="h-6 w-6" />
                        </div>
                        <h2 className="text-lg font-extrabold text-zinc-950">
                            No se encontraron registros para «{termino}»
                        </h2>
                        <p className="text-xs sm:text-sm text-zinc-600">
                            Verifica que el código o número de DNI esté bien escrito sin
                            espacios adicionales, o intenta escaneando directamente el código
                            QR del certificado.
                        </p>
                    </div>
                )}

                {/* CASO 4: Pantalla inicial limpia antes de buscar */}
                {!termino && (
                    <div className="mx-auto max-w-3xl grid gap-4 sm:grid-cols-3 text-center">
                        {[
                            {
                                titulo: "Escaneo QR Instantáneo",
                                desc: "Usa la cámara de tu celular o haz clic en «Escanear QR» para validar sin escribir.",
                            },
                            {
                                titulo: "Búsqueda por Código o DNI",
                                desc: "Consulta certificados actuales y el archivo histórico migrado en segundos.",
                            },
                            {
                                titulo: "Respaldo Institucional",
                                desc: `Cada registro muestra los datos oficiales acreditados por ${empresaData.nombre}.`,
                            },
                        ].map((item, i) => (
                            <div
                                key={i}
                                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm space-y-2"
                            >
                                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-amber-400">
                                    <Award className="h-5 w-5" />
                                </div>
                                <h3 className="text-xs font-extrabold text-zinc-950">
                                    {item.titulo}
                                </h3>
                                <p className="text-xs text-zinc-600 leading-relaxed">
                                    {item.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            <div className="print:hidden">
                <BotonesFlotantesAyuda
                    telefonoWhatsapp={configSitio.telefonoWhatsappAsesoria}
                    nombreEmpresa={empresaData.nombre}
                />
                <FooterPublico nombreEmpresa={empresaData.nombre} />
            </div>
        </div>
    );
}