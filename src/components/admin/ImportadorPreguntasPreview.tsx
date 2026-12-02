// src/components/admin/ImportadorPreguntasPreview.tsx
"use client";

import React, { useState } from "react";
import {
    UploadCloud,
    Download,
    CheckCircle2,
    AlertTriangle,
    Trash2,
    Sparkles,
    Save,
    X,
    FileSpreadsheet,
} from "lucide-react";

interface PreguntaPreview {
    _tempId: string;
    enunciado: string;
    opcionA: string;
    opcionB: string;
    opcionC: string;
    opcionD: string;
    correcta: "A" | "B" | "C" | "D";
    categoriaTematica: string;
    referenciaNormativa: string;
    explicacionSolucion: string;
    esPreguntaDemo: boolean;
    _errores: string[];
}

interface ImportadorPreguntasPreviewProps {
    planSimulacroId?: string;
    cursoId?: string;
    moduloId?: string;
    leccionId?: string;
    tituloEvaluacion: string;
    mostrarToggleDemo?: boolean;
    onEjecutarAccion: (
        accion: string,
        datos: any,
        msgExito: string
    ) => Promise<void>;
}

function parsearCsvRobusto(textoCrudo: string): string[][] {
    const texto = textoCrudo
        .replace(/\u0000/g, "")
        .replace(/^\uFEFF/, "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n");

    const primeraLinea =
        texto.split("\n").find((l) => l.trim().length > 0) || "";

    const countPuntoComa = (primeraLinea.match(/;/g) || []).length;
    const countComa = (primeraLinea.match(/,/g) || []).length;
    const countTab = (primeraLinea.match(/\t/g) || []).length;

    const separador =
        countTab > countPuntoComa && countTab > countComa
            ? "\t"
            : countPuntoComa >= countComa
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

function normalizarLetraCorrecta(valor: string): "A" | "B" | "C" | "D" | null {
    const limpio = String(valor || "")
        .toUpperCase()
        .replace(/OPCION|OPCIÓN|ALTERNATIVA|LETRA/g, "")
        .replace(/[^A-D]/g, "");
    const letra = limpio.charAt(0);
    if (letra === "A" || letra === "B" || letra === "C" || letra === "D") {
        return letra;
    }
    return null;
}

export default function ImportadorPreguntasPreview({
    planSimulacroId,
    cursoId,
    moduloId,
    leccionId,
    tituloEvaluacion,
    mostrarToggleDemo = true,
    onEjecutarAccion,
}: ImportadorPreguntasPreviewProps) {
    const [preguntas, setPreguntas] = useState<PreguntaPreview[]>([]);
    const [nombreArchivo, setNombreArchivo] = useState<string>("");
    const [errorLectura, setErrorLectura] = useState<string | null>(null);
    const [guardando, setGuardando] = useState(false);

    function descargarPlantillaCsvPeru() {
        const encabezados = [
            "enunciado",
            "opcionA",
            "opcionB",
            "opcionC",
            "opcionD",
            "correcta",
            "categoriaTematica",
            "referenciaNormativa",
            "explicacionSolucion",
            "esPreguntaDemo",
        ].join(";");

        const ejemplo1 = [
            "¿Cuál es la finalidad principal de la Ley General de Contrataciones Públicas N.° 32069?",
            "Maximizar el valor de los recursos públicos con enfoque de gestión por resultados",
            "Reducir el número de proveedores inscritos en el RNP",
            "Eliminar los procedimientos de selección competitivos",
            "Centralizar todas las compras únicamente en el MEF",
            "A",
            "Marco Normativo",
            "Art. 1 de la Ley N.° 32069",
            "La norma busca maximizar el valor por dinero y asegurar contrataciones oportunas y eficientes.",
            "SI",
        ]
            .map((c) => `"${c.replace(/"/g, '""')}"`)
            .join(";");

        const ejemplo2 = [
            "¿Qué principio exige que las actuaciones en la contratación pública sean claras y accesibles?",
            "Principio de Reserva",
            "Principio de Transparencia",
            "Principio de Informalismo",
            "Principio de Exclusividad",
            "B",
            "Principios de Contratación",
            "Art. 5 de la Ley N.° 32069",
            "La transparencia garantiza información clara, oportuna y verificable en todas las fases.",
            "SI",
        ]
            .map((c) => `"${c.replace(/"/g, '""')}"`)
            .join(";");

        const contenido = `\uFEFF${encabezados}\n${ejemplo1}\n${ejemplo2}\n`;
        const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "plantilla-preguntas-oece.csv";
        a.click();
        URL.revokeObjectURL(url);
    }

    async function leerArchivoCsv(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setErrorLectura(null);

        if (
            file.name.toLowerCase().endsWith(".xlsx") ||
            file.name.toLowerCase().endsWith(".xls")
        ) {
            setErrorLectura(
                "El archivo seleccionado es Excel (.xlsx). En Excel ve a Archivo → Guardar como → 'CSV UTF-8 (delimitado por comas) (*.csv)' y vuelve a seleccionarlo."
            );
            setPreguntas([]);
            return;
        }

        const texto = await file.text();
        if (texto.startsWith("PK")) {
            setErrorLectura(
                "El contenido del archivo es binario (Excel comprimido). Guárdalo como CSV UTF-8 desde Excel."
            );
            setPreguntas([]);
            return;
        }

        const filas = parsearCsvRobusto(texto);
        if (filas.length < 2) {
            setErrorLectura(
                "El archivo está vacío o solo tiene la fila de encabezados. Agrega al menos una pregunta debajo de los títulos."
            );
            setPreguntas([]);
            return;
        }

        const encabezados = filas[0].map((h) =>
            h
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]/g, "")
        );

        const buscarCol = (posibles: string[], fallbackIndex: number) => {
            const idx = encabezados.findIndex((h) =>
                posibles.some((p) => h.includes(p))
            );
            return idx !== -1 ? idx : fallbackIndex;
        };

        const idxEnunciado = buscarCol(["enunciado", "pregunta"], 0);
        const idxA = buscarCol(["opciona", "alternativaa", "opca"], 1);
        const idxB = buscarCol(["opcionb", "alternativab", "opcb"], 2);
        const idxC = buscarCol(["opcionc", "alternativac", "opcc"], 3);
        const idxD = buscarCol(["opciond", "alternativad", "opcd"], 4);
        const idxCorrecta = buscarCol(["correcta", "respuesta", "clave"], 5);
        const idxTema = buscarCol(["categoria", "tema", "competencia"], 6);
        const idxNorma = buscarCol(["norma", "referencia", "baselegal", "articulo"], 7);
        const idxExplicacion = buscarCol(["explicacion", "sustento", "solucion"], 8);
        const idxDemo = buscarCol(["demo", "gratis", "muestra"], 9);

        const parseadas: PreguntaPreview[] = filas.slice(1).map((cols, idx) => {
            const enunciado = cols[idxEnunciado] || "";
            const opcionA = cols[idxA] || "";
            const opcionB = cols[idxB] || "";
            const opcionC = cols[idxC] || "";
            const opcionD = cols[idxD] || "";
            const letraDetectada = normalizarLetraCorrecta(cols[idxCorrecta] || "");
            const demoTexto = String(cols[idxDemo] || "").toLowerCase();

            const errores: string[] = [];
            if (enunciado.length < 4) errores.push("Falta el enunciado");
            if (!opcionA || !opcionB) errores.push("Faltan alternativas A o B");
            if (!letraDetectada) errores.push("Respuesta correcta inválida (usa A, B, C o D)");

            return {
                _tempId: `prev-${Date.now()}-${idx}`,
                enunciado,
                opcionA,
                opcionB,
                opcionC,
                opcionD,
                correcta: letraDetectada || "A",
                categoriaTematica: cols[idxTema] || "General",
                referenciaNormativa: cols[idxNorma] || "",
                explicacionSolucion: cols[idxExplicacion] || "",
                esPreguntaDemo: ["si", "sí", "true", "1", "x"].includes(demoTexto),
                _errores: errores,
            };
        });

        setNombreArchivo(file.name);
        setPreguntas(parseadas);
    }

    function actualizarPregunta(
        tempId: string,
        cambios: Partial<PreguntaPreview>
    ) {
        setPreguntas((prev) =>
            prev.map((p) => {
                if (p._tempId !== tempId) return p;
                const actualizada = { ...p, ...cambios };
                const errores: string[] = [];
                if (actualizada.enunciado.trim().length < 4)
                    errores.push("Falta el enunciado");
                if (!actualizada.opcionA.trim() || !actualizada.opcionB.trim())
                    errores.push("Faltan alternativas A o B");
                return { ...actualizada, _errores: errores };
            })
        );
    }

    function eliminarDePreview(tempId: string) {
        setPreguntas((prev) => prev.filter((p) => p._tempId !== tempId));
    }

    const validas = preguntas.filter((p) => p._errores.length === 0);
    const conError = preguntas.filter((p) => p._errores.length > 0);
    const cantidadDemo = validas.filter((p) => p.esPreguntaDemo).length;

    async function confirmarImportacion() {
        if (validas.length === 0) return;
        setGuardando(true);
        try {
            await onEjecutarAccion(
                "IMPORTAR_PREGUNTAS_LOTE",
                {
                    planSimulacroId: planSimulacroId || null,
                    cursoId: cursoId || null,
                    moduloId: moduloId || null,
                    leccionId: leccionId || null,
                    tituloEvaluacion,
                    preguntas: validas.map(({ _tempId, _errores, ...limpia }) => limpia),
                },
                `${validas.length} preguntas guardadas correctamente en ${tituloEvaluacion}`
            );
            setPreguntas([]);
            setNombreArchivo("");
        } finally {
            setGuardando(false);
        }
    }

    return (
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 space-y-4">
            {/* Barra superior: Descargar plantilla + Cargar CSV */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-zinc-900">
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>Importador de Preguntas con Vista Previa</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={descargarPlantillaCsvPeru}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100"
                    >
                        <Download className="h-3.5 w-3.5" />
                        <span>Descargar Plantilla CSV</span>
                    </button>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-zinc-800">
                        <UploadCloud className="h-3.5 w-3.5 text-amber-400" />
                        <span>Seleccionar CSV para Previsualizar</span>
                        <input
                            type="file"
                            accept=".csv,text/csv"
                            onChange={leerArchivoCsv}
                            className="hidden"
                        />
                    </label>
                </div>
            </div>

            {/* Aviso de error de archivo */}
            {errorLectura && (
                <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorLectura}</span>
                </div>
            )}

            {/* Panel de Vista Previa antes de Guardar */}
            {preguntas.length > 0 && (
                <div className="rounded-2xl border-2 border-zinc-950 bg-white p-4 space-y-4 shadow-md">
                    {/* Resumen y Botón Confirmar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
                        <div className="space-y-1">
                            <div className="text-xs font-extrabold text-zinc-950">
                                Archivo cargado:{" "}
                                <span className="font-mono text-zinc-600">{nombreArchivo}</span>
                            </div>
                            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-800">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {validas.length} listas para subir
                                </span>
                                {conError.length > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 text-red-800">
                                        <AlertTriangle className="h-3.5 w-3.5" />
                                        {conError.length} con observaciones (no se subirán)
                                    </span>
                                )}
                                {mostrarToggleDemo && (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-amber-900">
                                        <Sparkles className="h-3.5 w-3.5" />
                                        {cantidadDemo} marcadas como Demo
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setPreguntas([]);
                                    setNombreArchivo("");
                                }}
                                className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-100"
                            >
                                <X className="h-3.5 w-3.5" />
                                <span>Cancelar</span>
                            </button>

                            <button
                                type="button"
                                disabled={validas.length === 0 || guardando}
                                onClick={confirmarImportacion}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-xs font-extrabold text-white hover:bg-zinc-800 disabled:opacity-40"
                            >
                                <Save className="h-3.5 w-3.5 text-amber-400" />
                                <span>
                                    {guardando
                                        ? "Guardando..."
                                        : `Confirmar y Subir ${validas.length} Preguntas`}
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Lista scrollable con cada pregunta previsualizada */}
                    <div className="max-h-[460px] overflow-y-auto space-y-3 pr-1">
                        {preguntas.map((p, index) => {
                            const tieneErrores = p._errores.length > 0;
                            const opciones: { letra: "A" | "B" | "C" | "D"; texto: string }[] = [
                                { letra: "A", texto: p.opcionA },
                                { letra: "B", texto: p.opcionB },
                                { letra: "C", texto: p.opcionC },
                                { letra: "D", texto: p.opcionD },
                            ];

                            return (
                                <div
                                    key={p._tempId}
                                    className={`rounded-xl border p-3.5 space-y-2.5 text-xs ${tieneErrores
                                            ? "border-red-300 bg-red-50/50"
                                            : "border-zinc-200 bg-zinc-50"
                                        }`}
                                >
                                    {/* Encabezado de la pregunta */}
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="flex items-start gap-2 flex-1 min-w-[200px]">
                                            <span className="shrink-0 rounded-md bg-zinc-950 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                #{index + 1}
                                            </span>
                                            <div className="space-y-1 flex-1">
                                                <p className="font-extrabold text-zinc-950 leading-snug">
                                                    {p.enunciado || "(Enunciado vacío)"}
                                                </p>
                                                <div className="flex flex-wrap gap-1.5 text-[10px] text-zinc-500">
                                                    <span className="rounded bg-white border border-zinc-200 px-1.5 py-0.5 font-semibold">
                                                        Tema: {p.categoriaTematica}
                                                    </span>
                                                    {p.referenciaNormativa && (
                                                        <span className="rounded bg-white border border-zinc-200 px-1.5 py-0.5 font-semibold">
                                                            Norma: {p.referenciaNormativa}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Controles rápidos: Demo + Eliminar fila */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            {mostrarToggleDemo && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        actualizarPregunta(p._tempId, {
                                                            esPreguntaDemo: !p.esPreguntaDemo,
                                                        })
                                                    }
                                                    className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold border transition ${p.esPreguntaDemo
                                                            ? "border-amber-400 bg-amber-400 text-zinc-950"
                                                            : "border-zinc-300 bg-white text-zinc-600 hover:bg-zinc-100"
                                                        }`}
                                                >
                                                    {p.esPreguntaDemo ? "★ En Demo" : "Marcar Demo"}
                                                </button>
                                            )}

                                            <button
                                                type="button"
                                                onClick={() => eliminarDePreview(p._tempId)}
                                                title="Descartar esta pregunta"
                                                className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Errores detectados en esta fila */}
                                    {tieneErrores && (
                                        <div className="text-[11px] font-bold text-red-700">
                                            Observación: {p._errores.join(" • ")}
                                        </div>
                                    )}

                                    {/* Alternativas A, B, C, D (clic en cualquiera para cambiar la correcta) */}
                                    <div className="grid gap-1.5 sm:grid-cols-2">
                                        {opciones.map((op) => {
                                            const esCorrecta = p.correcta === op.letra;
                                            return (
                                                <button
                                                    key={op.letra}
                                                    type="button"
                                                    onClick={() =>
                                                        actualizarPregunta(p._tempId, {
                                                            correcta: op.letra,
                                                        })
                                                    }
                                                    title="Haz clic para marcar como respuesta correcta"
                                                    className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition ${esCorrecta
                                                            ? "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold"
                                                            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
                                                        }`}
                                                >
                                                    <span
                                                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold ${esCorrecta
                                                                ? "bg-emerald-600 text-white"
                                                                : "bg-zinc-200 text-zinc-800"
                                                            }`}
                                                    >
                                                        {op.letra}
                                                    </span>
                                                    <span className="leading-snug">
                                                        {op.texto || "(vacío)"}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {p.explicacionSolucion && (
                                        <div className="rounded-lg bg-white border border-zinc-200 px-2.5 py-1.5 text-[11px] text-zinc-600">
                                            <strong>Sustento:</strong> {p.explicacionSolucion}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}