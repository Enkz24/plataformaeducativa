// src/components/admin/TabEmpresaSliders.tsx
"use client";

import React, { useEffect, useState } from "react";
import DropzoneArchivo from "@/components/admin/DropzoneArchivo";
import {
    Save,
    Plus,
    Edit3,
    Trash2,
    HardDrive,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    PlayCircle,
} from "lucide-react";

interface TabEmpresaSlidersProps {
    subTabActiva: string;
    configSitio: any;
    sliders: any[];
    onEjecutarAccion: (
        accion: string,
        datos: any,
        msgExito: string
    ) => Promise<void>;
}

function normalizarPreview(url?: string | null) {
    if (!url) return "";
    if (url.startsWith("/uploads/")) return `/api${url}`;
    return url;
}

function esVideoUrl(url?: string | null) {
    const l = (url || "").toLowerCase().split("?")[0];
    return (
        l.endsWith(".mp4") ||
        l.endsWith(".webm") ||
        l.endsWith(".mov") ||
        l.endsWith(".ogg")
    );
}

const SLIDER_VACIO = {
    id: "",
    titulo: "",
    subtitulo: "",
    etiquetaSuperior: "FORMACIÓN PROFESIONAL • PERÚ",
    imagenFondoUrl: "",
    textoBotonPrincipal: "Explorar cursos",
    enlaceBotonPrincipal: "/cursos",
    textoBotonSecundario: "Simulador OECE",
    enlaceBotonSecundario: "/simulador-oece",
};

export default function TabEmpresaSliders({
    subTabActiva,
    configSitio,
    sliders,
    onEjecutarAccion,
}: TabEmpresaSlidersProps) {
    const [formEmpresa, setFormEmpresa] = useState({
        nombreEmpresa: "AULA PROFESIONAL",
        subtituloEmpresa: "Escuela de Gestión y Especialización",
        rucEmpresa: "",
        razonSocial: "",
        slogan: "Impulsa tu carrera profesional",
        logoUrl: "",
        direccionFisica: "",
        correoContacto: "",
        telefonoWhatsappAsesoria: "51983495578",
        telefonoWhatsappAlumnos: "51990945941",
        telefonoWhatsappCambioCorreo: "51949329563",
        mensajeBaseCambioCorreo:
            "Hola, ya no tengo acceso a mi correo registrado y solicito restaurar mi cuenta a este nuevo correo:",
        codigoCertificacionIsoDefault: "ISO 9001:2015 CO24.00145/U",
        firmaDirectorUrl: "",
        mostrarCintilloSuperior: true,
        textoCintilloSuperior:
            "Plataforma de Capacitación, Membresías y Simuladores OECE con Certificación QR",
    });

    const [formSlider, setFormSlider] = useState(SLIDER_VACIO);

    // Estado del Gestor de Archivos (/uploads)
    const [archivosDisco, setArchivosDisco] = useState<any[]>([]);
    const [totalMbDisco, setTotalMbDisco] = useState<number>(0);
    const [cargandoGaleria, setCargandoGaleria] = useState(false);
    const [filtroCarpeta, setFiltroCarpeta] = useState("TODAS");

    useEffect(() => {
        if (configSitio) {
            setFormEmpresa((prev) => ({ ...prev, ...configSitio }));
        }
    }, [configSitio]);

    async function cargarGaleriaDisco() {
        setCargandoGaleria(true);
        try {
            const res = await fetch("/api/upload");
            if (res.ok) {
                const json = await res.json();
                setArchivosDisco(json.archivos || []);
                setTotalMbDisco(json.totalMb || 0);
            }
        } finally {
            setCargandoGaleria(false);
        }
    }

    useEffect(() => {
        if (subTabActiva === "emp_galeria") {
            cargarGaleriaDisco();
        }
    }, [subTabActiva]);

    async function eliminarArchivoDeGaleria(url: string, enUso: boolean) {
        if (
            enUso &&
            !confirm(
                "Este archivo está siendo usado actualmente en la portada o en un curso. ¿Seguro que deseas eliminarlo del servidor?"
            )
        ) {
            return;
        }

        const res = await fetch("/api/upload", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url }),
        });
        if (res.ok) {
            await cargarGaleriaDisco();
        }
    }

    // =========================================================================
    // SUB-PESTAÑA 3: GALERÍA Y LIMPIEZA DE ARCHIVOS SUBIDOS (/uploads)
    // =========================================================================
    if (subTabActiva === "emp_galeria") {
        const filtrados =
            filtroCarpeta === "TODAS"
                ? archivosDisco
                : archivosDisco.filter((a) => a.carpeta === filtroCarpeta);

        return (
            <div className="space-y-6">
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h3 className="text-base font-extrabold flex items-center gap-2">
                                <HardDrive className="h-5 w-5" />
                                <span>
                                    Gestor de Imágenes y Videos Subidos ({archivosDisco.length}{" "}
                                    archivos • {totalMbDisco} MB ocupados)
                                </span>
                            </h3>
                            <p className="text-xs text-zinc-500">
                                Elimina cualquier imagen o video que aparezca como &laquo;Sin
                                usar&raquo; para no llenar tu servidor.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={cargarGaleriaDisco}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-xs font-extrabold hover:bg-zinc-100"
                        >
                            <RefreshCw
                                className={`h-3.5 w-3.5 ${cargandoGaleria ? "animate-spin" : ""}`}
                            />
                            <span>Actualizar Lista</span>
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-bold">
                        {[
                            "TODAS",
                            "sliders",
                            "empresa",
                            "cursos",
                            "membresias",
                            "firmas",
                            "materiales",
                        ].map((carp) => (
                            <button
                                key={carp}
                                type="button"
                                onClick={() => setFiltroCarpeta(carp)}
                                className={`rounded-lg px-3 py-1.5 uppercase text-[11px] ${filtroCarpeta === carp
                                        ? "bg-zinc-950 text-white"
                                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                                    }`}
                            >
                                {carp}
                            </button>
                        ))}
                    </div>

                    {filtrados.length === 0 ? (
                        <p className="py-8 text-center text-xs text-zinc-500">
                            No hay archivos guardados en esta carpeta.
                        </p>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {filtrados.map((arch) => (
                                <div
                                    key={arch.url}
                                    className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="relative h-32 w-full bg-zinc-900 flex items-center justify-center overflow-hidden">
                                            {esVideoUrl(arch.url) ? (
                                                <video
                                                    src={arch.previewUrl}
                                                    muted
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <img
                                                    src={arch.previewUrl}
                                                    alt={arch.nombre}
                                                    className="h-full w-full object-contain bg-zinc-100 p-1"
                                                />
                                            )}
                                            <span className="absolute top-2 left-2 rounded bg-zinc-950/85 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
                                                {arch.carpeta}
                                            </span>
                                            <span
                                                className={`absolute top-2 right-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-extrabold ${arch.enUso
                                                        ? "bg-emerald-600 text-white"
                                                        : "bg-amber-400 text-zinc-950"
                                                    }`}
                                            >
                                                {arch.enUso ? (
                                                    <>
                                                        <CheckCircle2 className="h-3 w-3" />
                                                        <span>En uso</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <AlertCircle className="h-3 w-3" />
                                                        <span>Sin usar</span>
                                                    </>
                                                )}
                                            </span>
                                        </div>

                                        <div className="p-3 space-y-1">
                                            <div
                                                className="text-[11px] font-bold text-zinc-900 truncate"
                                                title={arch.nombre}
                                            >
                                                {arch.nombre}
                                            </div>
                                            <div className="text-[10px] text-zinc-500">
                                                Tamaño: {arch.tamanoKb} KB
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-zinc-200 bg-white p-2.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                eliminarArchivoDeGaleria(arch.url, arch.enUso)
                                            }
                                            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-1.5 text-[11px] font-extrabold text-red-700 hover:bg-red-100"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span>Eliminar del Servidor</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // =========================================================================
    // SUB-PESTAÑA 2: SLIDERS DE PORTADA (FOTO O VIDEO MP4 + DESTINOS DE RUTA)
    // =========================================================================
    if (subTabActiva === "emp_sliders") {
        return (
            <div className="space-y-6">
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-extrabold">
                                {formSlider.id
                                    ? `Editando Slider: ${formSlider.titulo}`
                                    : "Agregar Nuevo Slider de Portada (Soporta Foto o Video MP4/WebM)"}
                            </h3>
                            <p className="text-xs text-zinc-500">
                                El primer slider sirve también como fondo detrás de la barra
                                superior de botones.
                            </p>
                        </div>
                        {formSlider.id && (
                            <button
                                type="button"
                                onClick={() => setFormSlider(SLIDER_VACIO)}
                                className="text-xs font-bold underline"
                            >
                                Cancelar edición
                            </button>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Etiqueta Superior
                            </label>
                            <input
                                value={formSlider.etiquetaSuperior}
                                onChange={(e) =>
                                    setFormSlider({
                                        ...formSlider,
                                        etiquetaSuperior: e.target.value,
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Título Principal del Slider
                            </label>
                            <input
                                placeholder="Ej: Diplomados y Cursos con Certificación QR"
                                value={formSlider.titulo}
                                onChange={(e) =>
                                    setFormSlider({ ...formSlider, titulo: e.target.value })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Subtítulo Descriptivo
                            </label>
                            <input
                                placeholder="Subtítulo del banner"
                                value={formSlider.subtitulo}
                                onChange={(e) =>
                                    setFormSlider({ ...formSlider, subtitulo: e.target.value })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Texto del Botón Principal
                            </label>
                            <input
                                placeholder="Ej: Explorar cursos"
                                value={formSlider.textoBotonPrincipal}
                                onChange={(e) =>
                                    setFormSlider({
                                        ...formSlider,
                                        textoBotonPrincipal: e.target.value,
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Destino al hacer clic en el Slider
                            </label>
                            <select
                                value={formSlider.enlaceBotonPrincipal}
                                onChange={(e) =>
                                    setFormSlider({
                                        ...formSlider,
                                        enlaceBotonPrincipal: e.target.value,
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-bold"
                            >
                                <option value="/cursos">/cursos (Cursos y Diplomados)</option>
                                <option value="/simulador-oece">
                                    /simulador-oece (Simulador OECE)
                                </option>
                                <option value="/membresias">
                                    /membresias (Planes de Membresía)
                                </option>
                                <option value="/aula-virtual">
                                    /aula-virtual (Aula Virtual)
                                </option>
                                <option value="/simulador-demo">
                                    /simulador-demo (Prueba Demo Gratis)
                                </option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Destino Botón Secundario
                            </label>
                            <select
                                value={formSlider.enlaceBotonSecundario}
                                onChange={(e) =>
                                    setFormSlider({
                                        ...formSlider,
                                        enlaceBotonSecundario: e.target.value,
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-bold"
                            >
                                <option value="/simulador-oece">
                                    /simulador-oece (Simulador OECE)
                                </option>
                                <option value="/simulador-demo">
                                    /simulador-demo (Prueba Demo Gratis)
                                </option>
                                <option value="/membresias">/membresias (Membresías)</option>
                                <option value="/cursos">/cursos (Cursos y Diplomados)</option>
                                <option value="/aula-virtual">
                                    /aula-virtual (Aula Virtual)
                                </option>
                            </select>
                        </div>

                        <div className="sm:col-span-2 lg:col-span-3">
                            <DropzoneArchivo
                                label="Subir Imagen o Video de Fondo del Slider (.jpg, .png, .webp, .mp4, .webm — reemplaza la anterior automáticamente)"
                                carpeta="sliders"
                                accept="image/*,video/mp4,video/webm"
                                valorActual={formSlider.imagenFondoUrl}
                                onChangeUrl={(url) =>
                                    setFormSlider({ ...formSlider, imagenFondoUrl: url })
                                }
                            />
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={async () => {
                            await onEjecutarAccion(
                                "GUARDAR_SLIDER",
                                formSlider,
                                formSlider.id
                                    ? "Slider actualizado correctamente"
                                    : "Slider publicado en la página de inicio"
                            );
                            setFormSlider(SLIDER_VACIO);
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                    >
                        <Plus className="h-4 w-4" />
                        <span>
                            {formSlider.id ? "Guardar Cambios del Slider" : "Publicar Slider"}
                        </span>
                    </button>
                </div>

                {/* Vista previa de todos los Sliders publicados con Editar y Eliminar (borra archivo físico) */}
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {sliders.map((s) => {
                        const preview = normalizarPreview(s.imagenFondoUrl);
                        const esVideo = esVideoUrl(s.imagenFondoUrl);
                        return (
                            <div
                                key={s.id}
                                className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm flex flex-col justify-between"
                            >
                                <div>
                                    <div className="relative h-36 w-full bg-zinc-900 overflow-hidden">
                                        {esVideo ? (
                                            <>
                                                <video
                                                    src={preview}
                                                    muted
                                                    loop
                                                    autoPlay
                                                    playsInline
                                                    className="h-full w-full object-cover"
                                                />
                                                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-zinc-950">
                                                    <PlayCircle className="h-3 w-3" />
                                                    <span>VIDEO</span>
                                                </span>
                                            </>
                                        ) : (
                                            <img
                                                src={preview}
                                                alt={s.titulo}
                                                className="h-full w-full object-cover"
                                            />
                                        )}
                                        <span className="absolute bottom-2 right-2 rounded bg-zinc-950/85 px-2 py-0.5 text-[10px] font-mono text-white">
                                            → {s.enlaceBotonPrincipal || "/cursos"}
                                        </span>
                                    </div>

                                    <div className="p-4">
                                        <h4 className="font-extrabold text-sm">{s.titulo}</h4>
                                        <p className="text-xs text-zinc-600 mt-1 line-clamp-2">
                                            {s.subtitulo}
                                        </p>
                                    </div>
                                </div>

                                <div className="px-4 pb-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs font-bold">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormSlider({
                                                id: s.id,
                                                titulo: s.titulo,
                                                subtitulo: s.subtitulo || "",
                                                etiquetaSuperior: s.etiquetaSuperior || "",
                                                imagenFondoUrl: s.imagenFondoUrl,
                                                textoBotonPrincipal:
                                                    s.textoBotonPrincipal || "Explorar cursos",
                                                enlaceBotonPrincipal:
                                                    s.enlaceBotonPrincipal === "#cursos-y-diplomados"
                                                        ? "/cursos"
                                                        : s.enlaceBotonPrincipal || "/cursos",
                                                textoBotonSecundario:
                                                    s.textoBotonSecundario || "Simulador OECE",
                                                enlaceBotonSecundario:
                                                    s.enlaceBotonSecundario === "#simulador-oece"
                                                        ? "/simulador-oece"
                                                        : s.enlaceBotonSecundario || "/simulador-oece",
                                            })
                                        }
                                        className="inline-flex items-center gap-1 underline"
                                    >
                                        <Edit3 className="h-3.5 w-3.5" />
                                        <span>Editar / Cambiar</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onEjecutarAccion(
                                                "ELIMINAR_SLIDER",
                                                { id: s.id },
                                                "Slider y archivo eliminados del servidor"
                                            )
                                        }
                                        className="inline-flex items-center gap-1 text-red-600 hover:underline"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>Eliminar</span>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    // =========================================================================
    // SUB-PESTAÑA 1: DATOS GENERALES DE LA EMPRESA, RUC, LOGO Y FIRMAS
    // =========================================================================
    return (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
            <div>
                <h3 className="text-base font-extrabold">
                    Datos Institucionales de la Empresa, RUC, Logo, Firmas y WhatsApp
                </h3>
                <p className="text-xs text-zinc-500">
                    Todo lo que guardes aquí actualiza automáticamente la portada, las
                    páginas dedicadas y los certificados PDF. Al reemplazar el Logo o la
                    Firma, el archivo anterior se elimina del servidor.
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                    <label className="block text-xs font-bold mb-1">
                        Nombre Comercial de la Empresa
                    </label>
                    <input
                        value={formEmpresa.nombreEmpresa}
                        onChange={(e) =>
                            setFormEmpresa({ ...formEmpresa, nombreEmpresa: e.target.value })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        Subtítulo Institucional
                    </label>
                    <input
                        value={formEmpresa.subtituloEmpresa}
                        onChange={(e) =>
                            setFormEmpresa({
                                ...formEmpresa,
                                subtituloEmpresa: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        Número de RUC de la Empresa
                    </label>
                    <input
                        placeholder="Ej: 20601234567"
                        value={formEmpresa.rucEmpresa || ""}
                        onChange={(e) =>
                            setFormEmpresa({ ...formEmpresa, rucEmpresa: e.target.value })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        Razón Social Legal
                    </label>
                    <input
                        placeholder="Ej: CENTRO DE CAPACITACIÓN S.A.C."
                        value={formEmpresa.razonSocial || ""}
                        onChange={(e) =>
                            setFormEmpresa({ ...formEmpresa, razonSocial: e.target.value })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        Dirección Física
                    </label>
                    <input
                        value={formEmpresa.direccionFisica || ""}
                        onChange={(e) =>
                            setFormEmpresa({
                                ...formEmpresa,
                                direccionFisica: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        Código ISO para Certificados
                    </label>
                    <input
                        value={formEmpresa.codigoCertificacionIsoDefault || ""}
                        onChange={(e) =>
                            setFormEmpresa({
                                ...formEmpresa,
                                codigoCertificacionIsoDefault: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        WhatsApp Asesoría Comercial (con 51)
                    </label>
                    <input
                        value={formEmpresa.telefonoWhatsappAsesoria}
                        onChange={(e) =>
                            setFormEmpresa({
                                ...formEmpresa,
                                telefonoWhatsappAsesoria: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        WhatsApp Soporte Alumnos (con 51)
                    </label>
                    <input
                        value={formEmpresa.telefonoWhatsappAlumnos}
                        onChange={(e) =>
                            setFormEmpresa({
                                ...formEmpresa,
                                telefonoWhatsappAlumnos: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold mb-1">
                        WhatsApp Restauración de Correo Gmail (wa.me/51...)
                    </label>
                    <input
                        value={formEmpresa.telefonoWhatsappCambioCorreo}
                        onChange={(e) =>
                            setFormEmpresa({
                                ...formEmpresa,
                                telefonoWhatsappCambioCorreo: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                    />
                </div>

                <div className="sm:col-span-2 lg:col-span-1">
                    <DropzoneArchivo
                        label="Logo de la Empresa (Reemplazar o Quitar)"
                        carpeta="empresa"
                        accept="image/*"
                        valorActual={formEmpresa.logoUrl || ""}
                        onChangeUrl={(url) =>
                            setFormEmpresa({ ...formEmpresa, logoUrl: url })
                        }
                    />
                </div>

                <div className="sm:col-span-2 lg:col-span-2">
                    <DropzoneArchivo
                        label="Firma Digital Principal para Certificados (Reemplazar o Quitar)"
                        carpeta="firmas"
                        accept="image/*"
                        valorActual={formEmpresa.firmaDirectorUrl || ""}
                        onChangeUrl={(url) =>
                            setFormEmpresa({ ...formEmpresa, firmaDirectorUrl: url })
                        }
                    />
                </div>
            </div>

            <button
                type="button"
                onClick={() =>
                    onEjecutarAccion(
                        "GUARDAR_EMPRESA",
                        formEmpresa,
                        "Configuración general de la empresa guardada"
                    )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-3 text-xs font-extrabold text-white hover:bg-zinc-800"
            >
                <Save className="h-4 w-4" />
                <span>Guardar Datos de la Empresa</span>
            </button>
        </div>
    );
}