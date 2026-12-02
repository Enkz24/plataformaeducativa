// src/lib/publico/cargarDatosPublicos.ts
import { prisma } from "@/lib/prisma";
import type { ProgramaItemLanding } from "@/components/home/CatalogoInteractivoLanding";
import type { SliderItemPortada } from "@/components/home/HeroSliderPortada";

export function normalizarMediaUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    const limpia = url.trim();
    if (!limpia) return null;
    if (limpia.startsWith("/uploads/")) {
        return limpia.replace("/uploads/", "/api/upload/");
    }
    return limpia;
}

export async function cargarDatosPublicosSitio() {
    let configSitio = {
        nombreEmpresa: "AULA PROFESIONAL",
        subtituloEmpresa: "Escuela de Gestión y Especialización",
        slogan: "Impulsa tu carrera profesional",
        logoUrl: null as string | null,
        telefonoWhatsappAsesoria: "51983495578",
        telefonoWhatsappAlumnos: "51990945941",
        telefonoWhatsappCambioCorreo: "51949329563",
        mensajeBaseCambioCorreo:
            "Hola, ya no tengo acceso a mi correo Gmail registrado y solicito restaurar mi cuenta a este nuevo correo:",
        mostrarCintilloSuperior: true,
        textoCintilloSuperior:
            "Plataforma de Capacitación, Membresías y Simulador de Examen OECE (Ley N.° 32069) con Certificación QR",
    };

    let slidersActivos: SliderItemPortada[] = [];
    let programasParaMostrar: ProgramaItemLanding[] = [];
    let planesMembresiaBD: any[] = [];
    let planesSimulacroBD: any[] = [];

    try {
        const [
            configEnBD,
            slidersEnBD,
            seccionesVisiblesEnBD,
            cursosSinSeccionEnBD,
            membresiasEnBD,
            simulacrosEnBD,
        ] = await Promise.all([
            prisma.configuracionSitio.findUnique({ where: { clave: "PRINCIPAL" } }),
            prisma.sliderPortada.findMany({
                where: { activo: true },
                orderBy: { orden: "asc" },
            }),
            prisma.seccionCursoTemporada.findMany({
                where: {
                    activa: true,
                    visibleEnInicio: true,
                    cerradoSoloInvitados: false,
                    temporada: { activa: true },
                },
                include: {
                    temporada: true,
                    docente: {
                        select: {
                            name: true,
                            nombres: true,
                            apellidos: true,
                            cargoActual: true,
                        },
                    },
                    curso: {
                        include: {
                            categoria: true,
                            profesor: {
                                select: {
                                    name: true,
                                    nombres: true,
                                    apellidos: true,
                                    cargoActual: true,
                                },
                            },
                            modulos: {
                                select: { titulo: true },
                                orderBy: { orden: "asc" },
                            },
                        },
                    },
                },
                orderBy: { createdAt: "desc" },
            }),
            prisma.cursoPrograma.findMany({
                where: { estado: "PUBLICADO", destacadoEnInicio: true },
                include: {
                    categoria: true,
                    profesor: {
                        select: {
                            name: true,
                            nombres: true,
                            apellidos: true,
                            cargoActual: true,
                        },
                    },
                    modulos: {
                        select: { titulo: true },
                        orderBy: { orden: "asc" },
                    },
                },
                orderBy: { createdAt: "desc" },
            }),
            prisma.planSuscripcionCatalogo.findMany({
                where: { activo: true },
                orderBy: { precio: "asc" },
            }),
            prisma.planSimulacroOECE.findMany({
                where: { activo: true, visibleEnInicio: true },
                orderBy: { precio: "asc" },
            }),
        ]);

        if (configEnBD) {
            configSitio = {
                nombreEmpresa: configEnBD.nombreEmpresa,
                subtituloEmpresa: configEnBD.subtituloEmpresa,
                slogan: configEnBD.slogan ?? configSitio.slogan,
                logoUrl: normalizarMediaUrl(configEnBD.logoUrl),
                telefonoWhatsappAsesoria: configEnBD.telefonoWhatsappAsesoria,
                telefonoWhatsappAlumnos: configEnBD.telefonoWhatsappAlumnos,
                telefonoWhatsappCambioCorreo: configEnBD.telefonoWhatsappCambioCorreo,
                mensajeBaseCambioCorreo: configEnBD.mensajeBaseCambioCorreo,
                mostrarCintilloSuperior: configEnBD.mostrarCintilloSuperior,
                textoCintilloSuperior:
                    configEnBD.textoCintilloSuperior ?? configSitio.textoCintilloSuperior,
            };
        }

        slidersActivos = slidersEnBD.map((s) => ({
            ...s,
            imagenFondoUrl:
                normalizarMediaUrl(s.imagenFondoUrl) || "/sliders/slider-default.jpg",
        }));

        const mapeadosDesdeSecciones: ProgramaItemLanding[] =
            seccionesVisiblesEnBD.map((sec) => {
                const docenteObj = sec.docente ?? sec.curso.profesor;
                const nombreDocente = sec.llevaDocente
                    ? docenteObj?.name ??
                    (`${docenteObj?.nombres ?? ""} ${docenteObj?.apellidos ?? ""
                        }`.trim() ||
                        "Docente Especialista")
                    : "Modalidad 100% Grabada (Autoaprendizaje)";

                return {
                    id: sec.id,
                    seccionId: sec.id,
                    codigoInterno: `${sec.curso.codigoInterno} • ${sec.nombreSeccion}`,
                    titulo: `${sec.curso.titulo} (${sec.nombreSeccion})`,
                    slug: `${sec.curso.slug}?seccion=${sec.codigoSeccion}`,
                    imagenPortada: normalizarMediaUrl(sec.curso.imagenPortada),
                    areaSlug: sec.curso.categoria.slug,
                    areaNombre: sec.curso.categoria.nombre,
                    subcategoriaEtiqueta:
                        sec.curso.subcategoriaEtiqueta ??
                        `${sec.temporada.nombre} • ${sec.cantidadSesionesHabilitadas} sesiones`,
                    tipoPrograma:
                        sec.curso.tipoPrograma === "SIMULACRO_OECE"
                            ? "CURSO"
                            : sec.curso.tipoPrograma,
                    modalidad: sec.modalidadSeccion,
                    horasAcademicas:
                        sec.horasAcreditadasSeccion ?? sec.curso.horasAcademicas,
                    creditos: Number(
                        sec.creditosAcreditadosSeccion ?? sec.curso.creditos ?? 0
                    ),
                    precioBase: Number(sec.precioSeccion),
                    precioOferta: sec.precioOfertaSeccion
                        ? Number(sec.precioOfertaSeccion)
                        : null,
                    fechaInicioTexto: sec.fechaInicioSeccion
                        ? new Date(sec.fechaInicioSeccion).toLocaleDateString("es-PE", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                        })
                        : sec.temporada.nombre,
                    horarioTexto:
                        sec.horarioSeccionTexto ??
                        sec.curso.horarioTexto ??
                        "Aula Virtual 24/7",
                    docenteNombre: nombreDocente,
                    docenteCargo: sec.llevaDocente
                        ? docenteObj?.cargoActual ?? "Especialista Acreditado"
                        : `${sec.cantidadSesionesHabilitadas} sesiones habilitadas`,
                    resumen: sec.curso.resumen,
                    modulosPrincipales:
                        sec.curso.modulos.length > 0
                            ? sec.curso.modulos.map((m) => m.titulo)
                            : ["Temario configurado en la sección"],
                };
            });

        const cursosYaIncluidosIds = new Set(
            seccionesVisiblesEnBD.map((s) => s.cursoId)
        );

        const mapeadosDesdeCursosBase: ProgramaItemLanding[] = cursosSinSeccionEnBD
            .filter((c) => !cursosYaIncluidosIds.has(c.id))
            .map((c) => ({
                id: c.id,
                seccionId: null,
                codigoInterno: c.codigoInterno,
                titulo: c.titulo,
                slug: c.slug,
                imagenPortada: normalizarMediaUrl(c.imagenPortada),
                areaSlug: c.categoria.slug,
                areaNombre: c.categoria.nombre,
                subcategoriaEtiqueta: c.subcategoriaEtiqueta ?? c.categoria.nombre,
                tipoPrograma:
                    c.tipoPrograma === "SIMULACRO_OECE" ? "CURSO" : c.tipoPrograma,
                modalidad: c.modalidad,
                horasAcademicas: c.horasAcademicas,
                creditos: Number(c.creditos ?? 0),
                precioBase: Number(c.precioBase),
                precioOferta: c.precioOferta ? Number(c.precioOferta) : null,
                fechaInicioTexto: c.fechaInicioClases
                    ? new Date(c.fechaInicioClases).toLocaleDateString("es-PE", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    })
                    : "Próxima temporada",
                horarioTexto: c.horarioTexto ?? "Horario según sección",
                docenteNombre:
                    c.profesor.name ??
                    (`${c.profesor.nombres ?? ""} ${c.profesor.apellidos ?? ""}`.trim() ||
                        "Especialista Acreditado"),
                docenteCargo: c.profesor.cargoActual ?? "Especialista Senior",
                resumen: c.resumen,
                modulosPrincipales:
                    c.modulos.length > 0
                        ? c.modulos.map((m) => m.titulo)
                        : ["Módulos configurables por temporada y sección"],
            }));

        programasParaMostrar = [
            ...mapeadosDesdeSecciones,
            ...mapeadosDesdeCursosBase,
        ];

        planesMembresiaBD = membresiasEnBD.map((m) => ({
            id: m.id,
            codigo: m.codigo,
            nombre: m.nombre,
            periodo: m.periodo,
            etiquetaDuracionTexto: m.etiquetaDuracionTexto,
            imagenPortada: normalizarMediaUrl(m.imagenPortada),
            descripcion: m.descripcion,
            precio: Number(m.precio),
            duracionDias: m.duracionDias,
            incluyeSimuladorOECE: m.incluyeSimuladorOECE,
            cantidadPreguntasSimulador: m.cantidadPreguntasSimulador,
            incluyeCertificados: m.incluyeCertificados,
            destacado: m.destacado,
        }));

        planesSimulacroBD = simulacrosEnBD.map((s) => ({
            id: s.id,
            codigo: s.codigo,
            nombre: s.nombre,
            nivel: s.nivel,
            imagenPortada: normalizarMediaUrl(s.imagenPortada),
            descripcion: s.descripcion,
            permiteVentaIndividual: s.permiteVentaIndividual,
            precio: Number(s.precio),
            precioOferta: s.precioOferta ? Number(s.precioOferta) : null,
            duracionDiasVigencia: s.duracionDiasVigencia,
            intentosMaximosSimulacro: s.intentosMaximosSimulacro,
            cantidadPreguntasHabilitadas: s.cantidadPreguntasHabilitadas,
            habilitarDemoEnInicio: s.habilitarDemoEnInicio,
            cantidadPreguntasDemo: s.cantidadPreguntasDemo,
        }));
    } catch (e) {
        console.error("Error cargando datos públicos:", e);
    }

    return {
        configSitio,
        slidersActivos,
        programasParaMostrar,
        planesMembresiaBD,
        planesSimulacroBD,
    };
}