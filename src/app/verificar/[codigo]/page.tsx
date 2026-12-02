// src/app/verificar/[codigo]/page.tsx
import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import ConstanciaHistoricaCompacta from "@/components/certificados/ConstanciaHistoricaCompacta";
import { ArrowLeft, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

function formatearFechaCorta(fecha?: Date | null): string | null {
    if (!fecha) return null;
    const d = new Date(fecha);
    if (isNaN(d.getTime())) return null;
    const dia = String(d.getUTCDate()).padStart(2, "0");
    const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
    const anio = d.getUTCFullYear();
    return `${dia}/${mes}/${anio}`;
}

export default async function VerificarCodigoPage({
    params,
}: {
    params: { codigo: string };
}) {
    const codigoBuscado = decodeURIComponent(params.codigo || "").trim();

    const [{ configSitio }, certificado] = await Promise.all([
        cargarDatosPublicosSitio(),
        prisma.certificado.findFirst({
            where: {
                OR: [
                    { codigoUnico: { equals: codigoBuscado, mode: "insensitive" } },
                    {
                        codigoVerificacionQR: {
                            equals: codigoBuscado,
                            mode: "insensitive",
                        },
                    },
                ],
            },
        }),
    ]);

    if (!certificado) {
        return (
            <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
                <HeaderPublico
                    nombreEmpresa={configSitio.nombreEmpresa}
                    subtituloEmpresa={configSitio.subtituloEmpresa}
                    logoUrl={configSitio.logoUrl}
                />
                <main className="mx-auto flex-1 max-w-xl px-4 py-16 text-center space-y-4">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                        <ShieldAlert className="h-7 w-7" />
                    </div>
                    <h1 className="text-2xl font-extrabold">Certificado no encontrado</h1>
                    <p className="text-sm text-zinc-600">
                        No existe ningún registro con el código{" "}
                        <span className="font-mono font-bold text-zinc-900">
                            {codigoBuscado}
                        </span>
                        . Verifica que no tenga espacios de más o busca por tu número de DNI
                        en la portada.
                    </p>
                    <Link
                        href="/?vista=publica#diplomas-verificacion"
                        className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Volver al Verificador</span>
                    </Link>
                </main>
                <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
            </div>
        );
    }

    const detalle = (certificado.detalleModulosYNotasReverso as any) || {};
    const docenteLimpio =
        detalle.docenteOriginal ||
        String(certificado.seccionNombreImpreso || "")
            .replace(/^Docente:\s*/i, "")
            .trim();

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950">
            <div className="print:hidden">
                <HeaderPublico
                    nombreEmpresa={configSitio.nombreEmpresa}
                    subtituloEmpresa={configSitio.subtituloEmpresa}
                    logoUrl={configSitio.logoUrl}
                />
            </div>

            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-6 print:p-0">
                <div className="print:hidden">
                    <Link
                        href="/?vista=publica#diplomas-verificacion"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-600 hover:text-zinc-950"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Consultar otro certificado o DNI</span>
                    </Link>
                </div>

                <ConstanciaHistoricaCompacta
                    empresa={{
                        nombre: configSitio.nombreEmpresa,
                        subtitulo: configSitio.subtituloEmpresa,
                        razonSocial: (configSitio as any).razonSocial || null,
                        ruc: (configSitio as any).rucEmpresa || null,
                        logoUrl: configSitio.logoUrl,
                        firmaDirectorUrl: (configSitio as any).firmaDirectorUrl || null,
                        iso: (configSitio as any).codigoCertificacionIsoDefault || null,
                    }}
                    certificado={{
                        codigoUnico: certificado.codigoUnico,
                        nombreCompletoTitular: certificado.nombreCompletoTitular,
                        dniTitular: certificado.dniTitular,
                        nombreProgramaImpreso: certificado.nombreProgramaImpreso,
                        categoriaEvento:
                            detalle.categoriaOriginal ||
                            certificado.temporadaNombreImpreso ||
                            "Curso de Especialización",
                        docenteNombre: docenteLimpio,
                        horasAcademicas: certificado.horasAcademicas,
                        tipoHoras: detalle.tipoHorasOriginal || "Lectivas",
                        fechaInicioTexto: formatearFechaCorta(certificado.fechaInicioCurso),
                        fechaFinTexto: formatearFechaCorta(certificado.fechaTerminoCurso),
                        anulado: certificado.anulado,
                        esMigradoExcel: certificado.esMigradoExcel,
                    }}
                />
            </main>

            <div className="print:hidden">
                <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
            </div>
        </div>
    );
}