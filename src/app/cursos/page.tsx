// src/app/cursos/page.tsx
import React from "react";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import BotonesFlotantesAyuda from "@/components/home/BotonesFlotantesAyuda";
import CatalogoInteractivoLanding from "@/components/home/CatalogoInteractivoLanding";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import { BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CursosPublicoPage() {
    const { configSitio, slidersActivos, programasParaMostrar } =
        await cargarDatosPublicosSitio();

    const fondoHero = slidersActivos[0]?.imagenFondoUrl || null;
    const esVideo = Boolean(
        fondoHero &&
        (fondoHero.toLowerCase().endsWith(".mp4") ||
            fondoHero.toLowerCase().endsWith(".webm"))
    );

    return (
        <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950 pb-16 md:pb-0">
            <HeaderPublico
                nombreEmpresa={configSitio.nombreEmpresa}
                subtituloEmpresa={configSitio.subtituloEmpresa}
                logoUrl={configSitio.logoUrl}
                sobreVideoHero={true}
            />

            {/* Hero dedicado con Video o Foto detrás del menú superior */}
            <section className="relative overflow-hidden bg-zinc-950 text-white -mt-[73px] pt-[125px] pb-16">
                {fondoHero && (
                    <div className="absolute inset-0 z-0">
                        {esVideo ? (
                            <video
                                src={fondoHero}
                                autoPlay
                                loop
                                muted
                                playsInline
                                className="h-full w-full object-cover opacity-45"
                            />
                        ) : (
                            <img
                                src={fondoHero}
                                alt="Cursos y Diplomados"
                                className="h-full w-full object-cover opacity-35"
                            />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/65 to-zinc-950" />
                    </div>
                )}

                <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-zinc-950">
                        <BookOpen className="h-3.5 w-3.5" />
                        CATÁLOGO OFICIAL • TEMPORADA VIGENTE
                    </span>
                    <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
                        Cursos, Diplomados y Especializaciones
                    </h1>
                    <p className="text-sm sm:text-base text-zinc-300 max-w-2xl">
                        Elige tu especialidad, aprende en vivo o con clases grabadas 24/7 y
                        obtén tu credencial verificable con código QR único.
                    </p>
                </div>
            </section>

            <main className="flex-1">
                {programasParaMostrar.length > 0 ? (
                    <CatalogoInteractivoLanding programas={programasParaMostrar} />
                ) : (
                    <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-zinc-500">
                        Aún no hay secciones ni cursos publicados en esta temporada.
                    </div>
                )}
            </main>

            <BotonesFlotantesAyuda
                telefonoWhatsapp={configSitio.telefonoWhatsappAsesoria}
                nombreEmpresa={configSitio.nombreEmpresa}
            />
            <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
        </div>
    );
}