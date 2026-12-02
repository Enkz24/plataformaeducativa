// src/components/admin/TabMigracionCertificados.tsx
"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
    UploadCloud,
    FileSpreadsheet,
    CheckCircle2,
    AlertTriangle,
    Play,
    Square,
    ExternalLink,
    Search,
    ClipboardPaste,
    Trash2,
    Database,
    ChevronLeft,
    ChevronRight,
    Loader2,
    CopyCheck,
} from "lucide-react";

interface FilaMigracion {
    curso: string;
    categoria: string;
    docente: string;
    alumno: string;
    codigo: string;
    fechaInicio: string;
    fechaFin: string;
    horas: string;
    tipoHoras: string;
    estado: string;
}

interface TabMigracionCertificadosProps {
    certificadosRecientes?: any[];
    totalCertificadosCount?: number;
    lotesMigracion?: any[];
    onRecargarDatos?: () => Promise<void> | void;
}

const TAMANO_LOTE = 100;
const POR_PAGINA = 30;

function parsearTablaRobusta(textoCrudo: string): string[][] {
    const texto = textoCrudo
        .replace(/\u0000/g, "")
        .replace(/^\uFEFF/, "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n");

    const lineasMuestra = texto
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 6);

    let tabs = 0;
    let puntosComa = 0;
    let comas = 0;
    for (const linea of lineasMuestra) {
        tabs += (linea.match(/\t/g) || []).length;
        puntosComa += (linea.match(/;/g) || []).length;
        comas += (linea.match(/,/g) || []).length;
    }

    const separador =
        tabs >= puntosComa && tabs >= comas && tabs > 0
            ? "\t"
            : puntosComa >= comas && puntosComa > 0
                ? ";"
                : ",";

    const filas: string[][] = [];
    let filaActual: string[] = [];
    let celdaActual = "";
    let dentroComillas = false;

    for (let i = 0; i < texto.length; i++) {
        const char = texto[i];
        const siguiente = texto[i + 1];

        if (char === '"') {
            if (dentroComillas && siguiente === '"') {
                celdaActual += '"';
                i++;
            } else {
                dentroComillas = !dentroComillas;
            }
        } else if (char === separador && !dentroComillas) {
            filaActual.push(celdaActual.trim());
            celdaActual = "";
        } else if (char === "\n" && !dentroComillas) {
            filaActual.push(celdaActual.trim());
            if (filaActual.some((c) => c.length > 0)) {
                filas.push(filaActual);
            }
            filaActual = [];
            celdaActual = "";
        } else {
            celdaActual += char;
        }
    }

    if (celdaActual.length > 0 || filaActual.length > 0) {
        filaActual.push(celdaActual.trim());
        if (filaActual.some((c) => c.length > 0)) {
            filas.push(filaActual);
        }
    }

    return filas;
}

function normalizarHeader(texto: string): string {
    return String(texto || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function extraerFilasICG(textoCrudo: string): { filas: FilaMigracion[] } {
    const matriz = parsearTablaRobusta(textoCrudo);
    if (matriz.length === 0) return { filas: [] };

    let indiceHeader = -1;
    for (let i = 0; i < Math.min(10, matriz.length); i++) {
        const norm = matriz[i].map(normalizarHeader);
        const tieneCurso = norm.some((c) => c === "curso" || c.includes("programa"));
        const tieneCodigo = norm.some((c) => c === "codigo" || c.includes("codigocert"));
        const tieneAlumno = norm.some((c) => c.includes("alumno") || c.includes("estudiante"));
        if ((tieneCurso && tieneCodigo) || (tieneAlumno && tieneCodigo)) {
            indiceHeader = i;
            break;
        }
    }

    const encabezadosNorm =
        indiceHeader >= 0 ? matriz[indiceHeader].map(normalizarHeader) : [];

    const buscarCol = (posibles: string[], fallback: number) => {
        if (indiceHeader === -1) return fallback;
        const idx = encabezadosNorm.findIndex((h) =>
            posibles.some((p) => h === p || h.includes(p))
        );
        return idx !== -1 ? idx : fallback;
    };

    const idxCurso = buscarCol(["curso", "programa"], 0);
    const idxEvento = buscarCol(["evento", "categoria", "tipocurso"], 1);
    const idxDocente = buscarCol(["docente", "profesor", "ponente"], 2);
    const idxAlumno = buscarCol(["alumno", "estudiante", "participante", "titular"], 3);
    const idxCodigo = buscarCol(["codigo"], 4);
    const idxFechaInicio = buscarCol(["fechainicio", "inicio"], 5);
    const idxFechaFin = buscarCol(["fechafin", "fin", "termino"], 6);
    const idxHoras = buscarCol(["horas"], 7);
    const idxTipoHoras = buscarCol(["tipohoras"], 8);
    const idxEstado = buscarCol(["estado"], 12);

    const inicioDatos = indiceHeader >= 0 ? indiceHeader + 1 : 0;
    const filas: FilaMigracion[] = [];

    for (let i = inicioDatos; i < matriz.length; i++) {
        const cols = matriz[i];
        const curso = (cols[idxCurso] || "").replace(/^"+|"+$/g, "").trim();
        const codigo = (cols[idxCodigo] || "").trim();
        const alumno = (cols[idxAlumno] || "").trim();

        if (!curso || !codigo) continue;

        filas.push({
            curso,
            categoria: (cols[idxEvento] || "Curso de Especialización").trim(),
            docente: (cols[idxDocente] || "").trim(),
            alumno,
            codigo,
            fechaInicio: (cols[idxFechaInicio] || "").trim(),
            fechaFin: (cols[idxFechaFin] || "").trim(),
            horas: (cols[idxHoras] || "40").trim(),
            tipoHoras: (cols[idxTipoHoras] || "Lectivas").trim(),
            estado: (cols[idxEstado] || "Activo").trim(),
        });
    }

    return { filas };
}

export default function TabMigracionCertificados({
    certificadosRecientes = [],
    totalCertificadosCount = 0,
    lotesMigracion = [],
    onRecargarDatos,
}: TabMigracionCertificadosProps) {
    // Estados de importación
    const [filasDetectadas, setFilasDetectadas] = useState<FilaMigracion[]>([]);
    const [nombreOrigen, setNombreOrigen] = useState("");
    const [textoPegado, setTextoPegado] = useState("");
    const [mostrarPegado, setMostrarPegado] = useState(false);
    const [errorLectura, setErrorLectura] = useState<string | null>(null);
    const [filtroPreview, setFiltroPreview] = useState("");

    const [migrando, setMigrando] = useState(false);
    const detenerRef = useRef(false);
    const [progreso, setProgreso] = useState({
        loteActual: 0,
        totalLotes: 0,
        procesados: 0,
        certificadosOk: 0,
        usuariosNuevos: 0,
        erroresLotes: [] as string[],
        finalizado: false,
    });

    // Estados del Directorio Completo de Certificados (BD: Migrados + Plataforma)
    const [busquedaBD, setBusquedaBD] = useState("");
    const [tipoFiltroBD, setTipoFiltroBD] = useState<
        "TODOS" | "MIGRADOS" | "PLATAFORMA" | "ANULADOS"
    >("TODOS");
    const [paginaBD, setPaginaBD] = useState(1);
    const [totalFiltradoBD, setTotalFiltradoBD] = useState(totalCertificadosCount);
    const [totalPaginasBD, setTotalPaginasBD] = useState(1);
    const [certificadosBD, setCertificadosBD] = useState<any[]>(
        certificadosRecientes
    );
    const [cargandoBD, setCargandoBD] = useState(false);

    const consultarDirectorioBD = useCallback(
        async (
            q: string,
            tipo: "TODOS" | "MIGRADOS" | "PLATAFORMA" | "ANULADOS",
            pagina: number
        ) => {
            setCargandoBD(true);
            try {
                const res = await fetch("/api/admin/configuracion", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        accion: "BUSCAR_CERTIFICADOS",
                        datos: { q, tipo, pagina, porPagina: POR_PAGINA },
                    }),
                });
                const data = await res.json();
                if (res.ok && data.ok) {
                    setCertificadosBD(data.certificados || []);
                    setTotalFiltradoBD(data.totalFiltrado || 0);
                    setTotalPaginasBD(data.totalPaginas || 1);
                }
            } catch (e) {
                console.error("Error buscando certificados:", e);
            } finally {
                setCargandoBD(false);
            }
        },
        []
    );

    // Debounce al escribir en el buscador o cambiar filtro/página
    useEffect(() => {
        const timer = setTimeout(() => {
            consultarDirectorioBD(busquedaBD, tipoFiltroBD, paginaBD);
        }, 300);
        return () => clearTimeout(timer);
    }, [busquedaBD, tipoFiltroBD, paginaBD, consultarDirectorioBD]);

    // Detecta códigos duplicados dentro del mismo archivo/pegado
    const { codigosDuplicadosSet, cantidadFilasDuplicadas } = useMemo(() => {
        const conteo = new Map<string, number>();
        for (const f of filasDetectadas) {
            const clave = f.codigo.toUpperCase();
            conteo.set(clave, (conteo.get(clave) || 0) + 1);
        }
        const dups = new Set<string>();
        let repetidas = 0;
        conteo.forEach((cantidad, clave) => {
            if (cantidad > 1) {
                dups.add(clave);
                repetidas += cantidad - 1;
            }
        });
        return { codigosDuplicadosSet: dups, cantidadFilasDuplicadas: repetidas };
    }, [filasDetectadas]);

    function eliminarDuplicadosInternos() {
        const vistos = new Set<string>();
        const unicas: FilaMigracion[] = [];
        for (const f of filasDetectadas) {
            const clave = f.codigo.toUpperCase();
            if (!vistos.has(clave)) {
                vistos.add(clave);
                unicas.push(f);
            }
        }
        setFilasDetectadas(unicas);
    }

    async function manejarArchivo(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setErrorLectura(null);
        setProgreso((p) => ({ ...p, finalizado: false, erroresLotes: [] }));

        if (
            file.name.toLowerCase().endsWith(".xlsx") ||
            file.name.toLowerCase().endsWith(".xls")
        ) {
            setErrorLectura(
                "Subiste un archivo binario (.xlsx). Guárdalo como 'CSV UTF-8 (*.csv)' o usa el botón 'Pegar desde Excel'."
            );
            setFilasDetectadas([]);
            return;
        }

        const texto = await file.text();
        if (texto.startsWith("PK")) {
            setErrorLectura(
                "El archivo es un Excel comprimido (.xlsx). Guárdalo como CSV UTF-8 o pega las filas directamente."
            );
            setFilasDetectadas([]);
            return;
        }

        const { filas } = extraerFilasICG(texto);
        if (filas.length === 0) {
            setErrorLectura(
                "No se detectaron registros válidos con columnas Curso y Codigo."
            );
            setFilasDetectadas([]);
            return;
        }

        setNombreOrigen(file.name);
        setFilasDetectadas(filas);
        setMostrarPegado(false);
    }

    function procesarTextoPegado() {
        setErrorLectura(null);
        const { filas } = extraerFilasICG(textoPegado);
        if (filas.length === 0) {
            setErrorLectura(
                "No se encontraron filas válidas. Incluye la fila de encabezados (Curso, Evento, Docente, Alumno, Codigo...)."
            );
            return;
        }
        setNombreOrigen(`Pegado-Excel-${new Date().toISOString().slice(0, 10)}`);
        setFilasDetectadas(filas);
        setMostrarPegado(false);
    }

    async function iniciarMigracionPorLotes() {
        if (filasDetectadas.length === 0 || migrando) return;

        const totalLotes = Math.ceil(filasDetectadas.length / TAMANO_LOTE);
        detenerRef.current = false;
        setMigrando(true);
        setProgreso({
            loteActual: 0,
            totalLotes,
            procesados: 0,
            certificadosOk: 0,
            usuariosNuevos: 0,
            erroresLotes: [],
            finalizado: false,
        });

        let acumProcesados = 0;
        let acumCertificados = 0;
        let acumUsuarios = 0;
        const errores: string[] = [];

        for (let i = 0; i < totalLotes; i++) {
            if (detenerRef.current) {
                errores.push(`Detenido manualmente en lote ${i + 1}/${totalLotes}.`);
                break;
            }

            const inicio = i * TAMANO_LOTE;
            const bloque = filasDetectadas.slice(inicio, inicio + TAMANO_LOTE);

            setProgreso((prev) => ({ ...prev, loteActual: i + 1 }));

            try {
                const res = await fetch("/api/admin/configuracion", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        accion: "IMPORTAR_CERTIFICADOS_EXCEL",
                        datos: {
                            nombreArchivo: `${nombreOrigen || "ICG-Historico"} (Lote ${i + 1
                                }/${totalLotes})`,
                            filas: bloque,
                        },
                    }),
                });

                const data = await res.json();
                if (!res.ok) {
                    errores.push(
                        `Lote ${i + 1}: ${data?.error || "Error del servidor"}`
                    );
                } else {
                    acumCertificados += Number(data.certificadosImportados || 0);
                    acumUsuarios += Number(data.usuariosCreados || 0);
                }
            } catch (err: any) {
                errores.push(
                    `Lote ${i + 1}: Error de red (${err?.message || "sin conexión"})`
                );
            }

            acumProcesados += bloque.length;
            setProgreso({
                loteActual: i + 1,
                totalLotes,
                procesados: acumProcesados,
                certificadosOk: acumCertificados,
                usuariosNuevos: acumUsuarios,
                erroresLotes: [...errores],
                finalizado: false,
            });
        }

        setMigrando(false);
        setProgreso((prev) => ({ ...prev, finalizado: true }));

        if (onRecargarDatos) await onRecargarDatos();
        await consultarDirectorioBD(busquedaBD, tipoFiltroBD, 1);
        setPaginaBD(1);
    }

    const filasFiltradasPreview = filtroPreview.trim()
        ? filasDetectadas.filter((f) => {
            const q = filtroPreview.toLowerCase();
            return (
                f.alumno.toLowerCase().includes(q) ||
                f.codigo.toLowerCase().includes(q) ||
                f.curso.toLowerCase().includes(q)
            );
        })
        : filasDetectadas;

    const porcentajeAvance =
        filasDetectadas.length > 0
            ? Math.min(
                100,
                Math.round((progreso.procesados / filasDetectadas.length) * 100)
            )
            : 0;

    return (
        <div className="space-y-6">
            {/* RESUMEN GENERAL */}
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-500">
                        <Database className="h-4 w-4 text-zinc-900" />
                        <span>Total Certificados en BD</span>
                    </div>
                    <div className="mt-2 text-3xl font-black text-zinc-950">
                        {totalCertificadosCount.toLocaleString("es-PE")}
                    </div>
                </div>

                <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                    <div className="text-xs font-bold text-zinc-500">
                        Lotes de Migración Registrados
                    </div>
                    <div className="mt-2 text-3xl font-black text-zinc-950">
                        {lotesMigracion.length}
                    </div>
                </div>

                <div className="rounded-2xl border border-zinc-200 bg-zinc-950 p-5 text-white shadow-sm">
                    <div className="text-xs font-bold text-amber-400">
                        Control Antiduplicados Activo
                    </div>
                    <div className="mt-1 text-sm font-extrabold">
                        Upsert por Código + Lotes de {TAMANO_LOTE}
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-300">
                        Si un código ya existe en BD, se actualiza en lugar de duplicarse.
                    </p>
                </div>
            </div>

            {/* 1. ZONA DE IMPORTACIÓN MASIVA */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-extrabold text-zinc-950 flex items-center gap-2">
                            <FileSpreadsheet className="h-5 w-5" />
                            <span>1. Migrar Certificados Históricos (Formato ICG)</span>
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">
                            Pega desde Excel o sube tu CSV UTF-8. Detecta duplicados dentro
                            del archivo y evita duplicados en base de datos por código único.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setMostrarPegado((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-xs font-extrabold text-zinc-800 hover:bg-zinc-100"
                        >
                            <ClipboardPaste className="h-4 w-4" />
                            <span>Pegar desde Excel</span>
                        </button>

                        <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800">
                            <UploadCloud className="h-4 w-4 text-amber-400" />
                            <span>Seleccionar CSV / TSV</span>
                            <input
                                type="file"
                                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
                                onChange={manejarArchivo}
                                className="hidden"
                            />
                        </label>
                    </div>
                </div>

                {mostrarPegado && (
                    <div className="rounded-xl border border-zinc-300 bg-zinc-50 p-4 space-y-3">
                        <label className="block text-xs font-extrabold text-zinc-800">
                            Copia tus filas en Excel (Ctrl+C) incluyendo encabezados y pégalas
                            aquí (Ctrl+V):
                        </label>
                        <textarea
                            rows={6}
                            value={textoPegado}
                            onChange={(e) => setTextoPegado(e.target.value)}
                            placeholder="Curso	Evento	Docente	Alumno	Codigo	Fecha Inicio	Fecha Fin	Horas	Tipo Horas..."
                            className="w-full rounded-xl border border-zinc-300 bg-white p-3 font-mono text-[11px]"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setMostrarPegado(false)}
                                className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-xs font-bold"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={procesarTextoPegado}
                                className="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-extrabold text-white"
                            >
                                Analizar y Previsualizar
                            </button>
                        </div>
                    </div>
                )}

                {errorLectura && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{errorLectura}</span>
                    </div>
                )}

                {(migrando || progreso.finalizado) && (
                    <div className="rounded-2xl border-2 border-zinc-950 bg-zinc-950 p-5 text-white space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs font-extrabold">
                                {migrando
                                    ? `Migrando lote ${progreso.loteActual} de ${progreso.totalLotes}...`
                                    : "Proceso de migración finalizado"}
                            </div>
                            <div className="text-xs font-mono font-extrabold text-amber-400">
                                {progreso.procesados.toLocaleString("es-PE")} /{" "}
                                {filasDetectadas.length.toLocaleString("es-PE")} (
                                {porcentajeAvance}%)
                            </div>
                        </div>

                        <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-800">
                            <div
                                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                                style={{ width: `${porcentajeAvance}%` }}
                            />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex flex-wrap gap-4">
                                <span className="text-emerald-400 font-bold">
                                    Certificados guardados/actualizados:{" "}
                                    {progreso.certificadosOk.toLocaleString("es-PE")}
                                </span>
                                <span className="text-zinc-300 font-bold">
                                    Titulares nuevos:{" "}
                                    {progreso.usuariosNuevos.toLocaleString("es-PE")}
                                </span>
                            </div>

                            {migrando && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        detenerRef.current = true;
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-red-500"
                                >
                                    <Square className="h-3 w-3" />
                                    <span>Detener</span>
                                </button>
                            )}
                        </div>

                        {progreso.erroresLotes.length > 0 && (
                            <div className="rounded-xl bg-red-950/60 border border-red-500/40 p-3 text-[11px] text-red-200 space-y-1 max-h-32 overflow-y-auto">
                                {progreso.erroresLotes.map((err, i) => (
                                    <div key={i}>• {err}</div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* VISTA PREVIA ANTES DE MIGRAR */}
                {filasDetectadas.length > 0 && (
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-4">
                        {/* Alerta de duplicados internos dentro del Excel */}
                        {cantidadFilasDuplicadas > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                                <div className="flex items-center gap-2 font-bold">
                                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                                    <span>
                                        Se detectaron{" "}
                                        <strong>{cantidadFilasDuplicadas} filas con código repetido</strong>{" "}
                                        dentro de este archivo.
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    onClick={eliminarDuplicadosInternos}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-zinc-950 hover:bg-amber-400"
                                >
                                    <CopyCheck className="h-3.5 w-3.5" />
                                    <span>Quitar duplicados del lote</span>
                                </button>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-2 text-xs font-extrabold text-zinc-950">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                    <span>
                                        {filasDetectadas.length.toLocaleString("es-PE")}{" "}
                                        certificados listos en{" "}
                                        <span className="font-mono text-zinc-600">
                                            {nombreOrigen}
                                        </span>
                                    </span>
                                </div>
                                <p className="text-[11px] text-zinc-500 mt-0.5">
                                    Se enviarán en{" "}
                                    <strong>
                                        {Math.ceil(filasDetectadas.length / TAMANO_LOTE)} lotes
                                    </strong>{" "}
                                    de {TAMANO_LOTE} registros (códigos existentes en BD se
                                    actualizan sin duplicarse).
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative">
                                    <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-zinc-400" />
                                    <input
                                        value={filtroPreview}
                                        onChange={(e) => setFiltroPreview(e.target.value)}
                                        placeholder="Filtrar vista previa..."
                                        className="rounded-xl border border-zinc-300 bg-white pl-8 pr-3 py-1.5 text-xs"
                                    />
                                </div>

                                {!migrando && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFilasDetectadas([]);
                                            setNombreOrigen("");
                                            setProgreso((p) => ({ ...p, finalizado: false }));
                                        }}
                                        className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        <span>Limpiar</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    disabled={migrando}
                                    onClick={iniciarMigracionPorLotes}
                                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-500 disabled:opacity-50"
                                >
                                    <Play className="h-3.5 w-3.5" />
                                    <span>
                                        {migrando
                                            ? "Migrando..."
                                            : `Iniciar Migración (${filasDetectadas.length.toLocaleString(
                                                "es-PE"
                                            )})`}
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                            <table className="w-full text-left text-[11px]">
                                <thead className="bg-zinc-900 text-white">
                                    <tr>
                                        <th className="px-3 py-2">#</th>
                                        <th className="px-3 py-2">Código</th>
                                        <th className="px-3 py-2">Alumno (DNI)</th>
                                        <th className="px-3 py-2">Evento / Curso</th>
                                        <th className="px-3 py-2">Fechas / Horas</th>
                                        <th className="px-3 py-2">Estado</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100">
                                    {filasFiltradasPreview.slice(0, 50).map((f, idx) => {
                                        const esDup = codigosDuplicadosSet.has(
                                            f.codigo.toUpperCase()
                                        );
                                        return (
                                            <tr
                                                key={`${f.codigo}-${idx}`}
                                                className={esDup ? "bg-amber-50/70" : "hover:bg-zinc-50"}
                                            >
                                                <td className="px-3 py-2 text-zinc-400 font-mono">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-3 py-2 font-mono font-bold text-zinc-900 whitespace-nowrap">
                                                    {f.codigo}
                                                    {esDup && (
                                                        <span className="ml-1.5 rounded bg-amber-200 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-950">
                                                            REPETIDO
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 font-semibold text-zinc-800">
                                                    {f.alumno}
                                                </td>
                                                <td className="px-3 py-2 max-w-xs">
                                                    <div className="text-[10px] font-extrabold text-amber-700">
                                                        {f.categoria}
                                                    </div>
                                                    <div className="truncate font-semibold text-zinc-900">
                                                        {f.curso}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-zinc-600">
                                                    <div>
                                                        {f.fechaInicio} — {f.fechaFin}
                                                    </div>
                                                    <div className="font-bold text-zinc-900">
                                                        {f.horas} hrs {f.tipoHoras}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2">
                                                    <span
                                                        className={`rounded px-2 py-0.5 text-[10px] font-extrabold ${f.estado.toLowerCase() === "anulado"
                                                                ? "bg-red-100 text-red-700"
                                                                : "bg-emerald-100 text-emerald-800"
                                                            }`}
                                                    >
                                                        {f.estado}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {filasFiltradasPreview.length > 50 && (
                                <div className="border-t border-zinc-200 bg-zinc-50 px-3 py-2 text-center text-[11px] font-semibold text-zinc-500">
                                    Mostrando los primeros 50 de{" "}
                                    {filasFiltradasPreview.length.toLocaleString("es-PE")}{" "}
                                    registros detectados.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* 2. DIRECTORIO COMPLETO CON BUSCADOR (MIGRADOS + PLATAFORMA) */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h4 className="text-base font-extrabold text-zinc-950">
                            2. Directorio Completo de Certificados (
                            {totalFiltradoBD.toLocaleString("es-PE")} encontrados)
                        </h4>
                        <p className="text-xs text-zinc-500">
                            Busca por nombre del alumno, DNI, código o curso tanto en
                            certificados migrados como en los emitidos por la plataforma.
                        </p>
                    </div>
                </div>

                {/* Buscador + Filtros de origen */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[260px]">
                        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                        <input
                            type="text"
                            value={busquedaBD}
                            onChange={(e) => {
                                setBusquedaBD(e.target.value);
                                setPaginaBD(1);
                            }}
                            placeholder="Buscar por nombre, DNI, código (Ej: 25489-41647880) o curso..."
                            className="w-full rounded-xl border border-zinc-300 bg-zinc-50 pl-9 pr-4 py-2.5 text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-950"
                        />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                        {(
                            [
                                { id: "TODOS", label: "Todos" },
                                { id: "MIGRADOS", label: "Históricos (Excel)" },
                                { id: "PLATAFORMA", label: "Plataforma" },
                                { id: "ANULADOS", label: "Anulados" },
                            ] as const
                        ).map((f) => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => {
                                    setTipoFiltroBD(f.id);
                                    setPaginaBD(1);
                                }}
                                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${tipoFiltroBD === f.id
                                        ? "bg-zinc-950 text-white"
                                        : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                                    }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Tabla de resultados paginados */}
                {cargandoBD ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-xs font-bold text-zinc-500">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Buscando en el directorio de certificados...</span>
                    </div>
                ) : certificadosBD.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-300 py-10 text-center text-xs text-zinc-500">
                        No se encontraron certificados con ese criterio de búsqueda.
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto rounded-xl border border-zinc-200">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-zinc-100 text-zinc-700">
                                    <tr>
                                        <th className="px-3 py-2.5">Código</th>
                                        <th className="px-3 py-2.5">Titular / DNI</th>
                                        <th className="px-3 py-2.5">Programa</th>
                                        <th className="px-3 py-2.5">Horas</th>
                                        <th className="px-3 py-2.5">Origen</th>
                                        <th className="px-3 py-2.5 text-right">Constancia QR</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100">
                                    {certificadosBD.map((c: any) => (
                                        <tr key={c.id} className="hover:bg-zinc-50">
                                            <td className="px-3 py-2 font-mono font-bold whitespace-nowrap">
                                                {c.codigoUnico}
                                                {c.anulado && (
                                                    <span className="ml-1.5 rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-extrabold text-red-700">
                                                        ANULADO
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2">
                                                <div className="font-bold text-zinc-900">
                                                    {c.nombreCompletoTitular}
                                                </div>
                                                <div className="text-[11px] text-zinc-500">
                                                    DNI: {c.dniTitular}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2 max-w-xs truncate font-semibold">
                                                {c.nombreProgramaImpreso}
                                            </td>
                                            <td className="px-3 py-2 whitespace-nowrap font-bold">
                                                {c.horasAcademicas} hrs
                                            </td>
                                            <td className="px-3 py-2 whitespace-nowrap">
                                                {c.esMigradoExcel ? (
                                                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                                                        Histórico
                                                    </span>
                                                ) : (
                                                    <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                        Plataforma
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-right whitespace-nowrap">
                                                <Link
                                                    href={`/diplomas-verificacion?codigo=${encodeURIComponent(
                                                        c.codigoUnico
                                                    )}`}
                                                    target="_blank"
                                                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-zinc-900 hover:bg-zinc-100"
                                                >
                                                    <span>Ver</span>
                                                    <ExternalLink className="h-3 w-3" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Paginación */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                            <span className="font-semibold text-zinc-500">
                                Página <strong>{paginaBD}</strong> de{" "}
                                <strong>{totalPaginasBD}</strong> (
                                {totalFiltradoBD.toLocaleString("es-PE")} registros)
                            </span>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={paginaBD <= 1}
                                    onClick={() => setPaginaBD((p) => Math.max(1, p - 1))}
                                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 font-bold hover:bg-zinc-100 disabled:opacity-40"
                                >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                    <span>Anterior</span>
                                </button>
                                <button
                                    type="button"
                                    disabled={paginaBD >= totalPaginasBD}
                                    onClick={() =>
                                        setPaginaBD((p) => Math.min(totalPaginasBD, p + 1))
                                    }
                                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 font-bold hover:bg-zinc-100 disabled:opacity-40"
                                >
                                    <span>Siguiente</span>
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}