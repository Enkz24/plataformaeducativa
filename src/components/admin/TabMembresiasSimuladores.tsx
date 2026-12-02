// src/components/admin/TabMembresiasSimuladores.tsx
"use client";

import React, { useMemo, useState } from "react";
import DropzoneArchivo from "@/components/admin/DropzoneArchivo";
import {
    Download,
    Upload,
    Edit3,
    Trash2,
    Plus,
    Crown,
    ClipboardCheck,
    Save,
    X,
    CheckCircle2,
    AlertTriangle,
    Sparkles,
    Search,
    Eye,
} from "lucide-react";

interface TabMembresiasSimuladoresProps {
    subTabActiva: string;
    membresias: any[];
    simuladores: any[];
    cursos: any[];
    onEjecutarAccion: (
        accion: string,
        datos: any,
        msgExito: string
    ) => Promise<void>;
}

interface PreguntaBorrador {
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
}

function descargarPlantillaPreguntasCSV() {
    const encabezados =
        "Enunciado;OpcionA;OpcionB;OpcionC;OpcionD;Correcta;Categoria;ReferenciaNormativa;Explicacion;EsDemo";
    const fila1 =
        '"¿Cuál es la finalidad de la Ley N° 32069?";"Maximizar el valor por dinero en las contrataciones públicas";"Evitar controles";"Contratar sin proceso";"Ninguna de las anteriores";"A";"Actuaciones Preparatorias";"Ley N° 32069 Art. 1";"La ley busca maximizar el valor de los recursos públicos bajo gestión por resultados.";"SI"';
    const fila2 =
        '"¿Qué sistema registra los procedimientos de selección?";"SIAF";"SEACE 3.0";"SIGA";"PDT";"B";"Métodos de Contratación";"Reglamento Ley 32069";"El SEACE registra y difunde los procedimientos de selección públicos.";"SI"';

    const csv = `\uFEFF${encabezados}\n${fila1}\n${fila2}\n`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plantilla_estandar_simulador.csv";
    a.click();
    URL.revokeObjectURL(url);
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

function normalizarLetra(valor: string): "A" | "B" | "C" | "D" {
    const l = String(valor || "A")
        .toUpperCase()
        .replace(/OPCION|OPCIÓN|ALTERNATIVA|LETRA/g, "")
        .replace(/[^A-D]/g, "")
        .charAt(0);
    if (l === "B" || l === "C" || l === "D") return l;
    return "A";
}

function parsearCSVAPreguntas(textoCsv: string): PreguntaBorrador[] {
    const filas = parsearCsvRobusto(textoCsv);
    if (filas.length === 0) return [];

    const primeraFilaNorm = filas[0].map((h) =>
        h
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]/g, "")
    );

    const tieneEncabezado = primeraFilaNorm.some(
        (h) => h.includes("enunciado") || h.includes("pregunta") || h.includes("opciona")
    );

    const buscarCol = (posibles: string[], fallbackIndex: number) => {
        if (!tieneEncabezado) return fallbackIndex;
        const idx = primeraFilaNorm.findIndex((h) =>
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

    const filasDatos = tieneEncabezado ? filas.slice(1) : filas;

    return filasDatos
        .map((cols, idx) => {
            const demoTxt = String(cols[idxDemo] || "").toLowerCase();
            return {
                _tempId: `csv-${Date.now()}-${idx}`,
                enunciado: cols[idxEnunciado] || "",
                opcionA: cols[idxA] || "",
                opcionB: cols[idxB] || "",
                opcionC: cols[idxC] || "",
                opcionD: cols[idxD] || "",
                correcta: normalizarLetra(cols[idxCorrecta] || "A"),
                categoriaTematica: cols[idxTema] || "General",
                referenciaNormativa: cols[idxNorma] || "",
                explicacionSolucion: cols[idxExplicacion] || "",
                esPreguntaDemo: ["si", "sí", "true", "1", "x"].includes(demoTxt),
            };
        })
        .filter((p) => p.enunciado.trim().length > 0);
}

export default function TabMembresiasSimuladores({
    subTabActiva,
    membresias,
    simuladores,
    cursos,
    onEjecutarAccion,
}: TabMembresiasSimuladoresProps) {
    const [formMembresia, setFormMembresia] = useState({
        codigo: "normal-1mes",
        nombre: "Membresía Normal (1 Mes)",
        etiquetaDuracionTexto: "1 mes (30 días)",
        imagenPortada: "/membresias/normal.jpg",
        descripcion: "Acceso por 1 mes a los cursos y simuladores vinculados.",
        precio: 89,
        duracionDias: 30,
    });

    const [formSimulador, setFormSimulador] = useState({
        id: "",
        codigo: "simulador-oece-1",
        nombre: "Simulador 1 - Certificación OECE Ley N° 32069",
        nivel: "PREMIUM",
        imagenPortada: "/simuladores/sim1.jpg",
        descripcion:
            "Simulador con banco de preguntas oficial, cronómetro, modo práctica y retroalimentación.",
        permiteVentaIndividual: true,
        precio: 60,
        precioOferta: "",
        visibleEnInicio: true,
        duracionDiasVigencia: 30,
        intentosMaximosSimulacro: 10,
        cantidadPreguntasHabilitadas: 100,
        habilitarDemoEnInicio: true,
        cantidadPreguntasDemo: 5,
        vincularASuscripciones: true,
        membresiasIds: [] as string[],
        permitirVincularACursos: true,
        cursosIds: [] as string[],
    });

    // Estados para vista previa de CSV antes de guardar
    const [simuladorDestinoExcelId, setSimuladorDestinoExcelId] = useState("");
    const [preguntasPreview, setPreguntasPreview] = useState<PreguntaBorrador[]>(
        []
    );
    const [nombreArchivoCsv, setNombreArchivoCsv] = useState("");
    const [errorCsv, setErrorCsv] = useState<string | null>(null);
    const [guardandoLote, setGuardandoLote] = useState(false);

    // Estados para ver y editar preguntas YA GUARDADAS en BD
    const [busquedaBanco, setBusquedaBanco] = useState("");
    const [preguntaEditando, setPreguntaEditando] = useState<{
        id: string;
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
    } | null>(null);
    const [guardandoEdicion, setGuardandoEdicion] = useState(false);

    const simuladorActivoId =
        simuladorDestinoExcelId || simuladores?.[0]?.id || "";
    const simuladorActivo = simuladores.find((s) => s.id === simuladorActivoId);

    const preguntasGuardadas = useMemo(() => {
        if (!simuladorActivo) return [];
        const todas =
            simuladorActivo.evaluacionesSimulacro?.flatMap(
                (ev: any) => ev.preguntas || []
            ) || [];
        const q = busquedaBanco.trim().toLowerCase();
        if (!q) return todas;
        return todas.filter(
            (p: any) =>
                String(p.enunciado || "").toLowerCase().includes(q) ||
                String(p.categoriaTematica || "").toLowerCase().includes(q) ||
                String(p.referenciaNormativa || "").toLowerCase().includes(q)
        );
    }, [simuladorActivo, busquedaBanco]);

    function toggleIdEnArray(lista: string[], id: string): string[] {
        return lista.includes(id)
            ? lista.filter((item) => item !== id)
            : [...lista, id];
    }

    function limpiarFormularioSimulador() {
        setFormSimulador({
            id: "",
            codigo: `simulador-${simuladores.length + 1}`,
            nombre: "",
            nivel: "PREMIUM",
            imagenPortada: "/simuladores/sim1.jpg",
            descripcion: "",
            permiteVentaIndividual: true,
            precio: 60,
            precioOferta: "",
            visibleEnInicio: true,
            duracionDiasVigencia: 30,
            intentosMaximosSimulacro: 10,
            cantidadPreguntasHabilitadas: 100,
            habilitarDemoEnInicio: true,
            cantidadPreguntasDemo: 5,
            vincularASuscripciones: false,
            membresiasIds: [],
            permitirVincularACursos: false,
            cursosIds: [],
        });
    }

    async function manejarCargaArchivoCsv(
        e: React.ChangeEvent<HTMLInputElement>
    ) {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;

        setErrorCsv(null);

        if (
            f.name.toLowerCase().endsWith(".xlsx") ||
            f.name.toLowerCase().endsWith(".xls")
        ) {
            setErrorCsv(
                "Subiste un archivo Excel binario (.xlsx). En Excel guárdalo como 'CSV UTF-8 (delimitado por comas) (*.csv)' y vuelve a seleccionarlo."
            );
            setPreguntasPreview([]);
            return;
        }

        const txt = await f.text();
        if (txt.startsWith("PK")) {
            setErrorCsv(
                "El archivo tiene formato binario (.xlsx). Guárdalo como CSV UTF-8 desde Excel."
            );
            setPreguntasPreview([]);
            return;
        }

        const pregs = parsearCSVAPreguntas(txt);
        if (pregs.length === 0) {
            setErrorCsv(
                "No se detectaron preguntas en el archivo. Revisa que tenga columnas separadas por ';' o ',' siguiendo la plantilla."
            );
            setPreguntasPreview([]);
            return;
        }

        setNombreArchivoCsv(f.name);
        setPreguntasPreview(pregs);
    }

    function actualizarPreview(
        tempId: string,
        cambios: Partial<PreguntaBorrador>
    ) {
        setPreguntasPreview((prev) =>
            prev.map((p) => (p._tempId === tempId ? { ...p, ...cambios } : p))
        );
    }

    async function guardarPreguntasDesdePreview() {
        if (!simuladorActivoId) {
            alert("Primero crea o selecciona un Simulador destino.");
            return;
        }
        const validas = preguntasPreview.filter(
            (p) => p.enunciado.trim().length > 2 && p.opcionA.trim().length > 0
        );
        if (validas.length === 0) {
            alert("No hay preguntas válidas para guardar.");
            return;
        }

        setGuardandoLote(true);
        try {
            await onEjecutarAccion(
                "IMPORTAR_PREGUNTAS_LOTE",
                {
                    planSimulacroId: simuladorActivoId,
                    tituloEvaluacion: `Banco - ${simuladorActivo?.nombre || "Simulador"}`,
                    preguntas: validas.map(({ _tempId, ...limpia }) => limpia),
                },
                `${validas.length} preguntas guardadas en el Simulador`
            );
            setPreguntasPreview([]);
            setNombreArchivoCsv("");
        } finally {
            setGuardandoLote(false);
        }
    }

    function abrirEdicionPreguntaGuardada(preg: any) {
        const ops = [...(preg.opciones || [])].sort(
            (a: any, b: any) => (a.orden || 0) - (b.orden || 0)
        );
        const buscarTexto = (letra: string, idxFallback: number) =>
            ops.find((o: any) => o.letraOpcion === letra)?.textoOpcion ||
            ops[idxFallback]?.textoOpcion ||
            "";
        const opCorrecta = ops.find((o: any) => o.esCorrecta);

        setPreguntaEditando({
            id: preg.id,
            enunciado: preg.enunciado || "",
            opcionA: buscarTexto("A", 0),
            opcionB: buscarTexto("B", 1),
            opcionC: buscarTexto("C", 2),
            opcionD: buscarTexto("D", 3),
            correcta: normalizarLetra(opCorrecta?.letraOpcion || "A"),
            categoriaTematica: preg.categoriaTematica || "General",
            referenciaNormativa: preg.referenciaNormativa || "",
            explicacionSolucion: preg.explicacionSolucion || "",
            esPreguntaDemo: Boolean(preg.esPreguntaDemo),
        });
    }

    async function guardarEdicionPregunta() {
        if (!preguntaEditando) return;
        setGuardandoEdicion(true);
        try {
            await onEjecutarAccion(
                "EDITAR_PREGUNTA",
                preguntaEditando,
                "Pregunta actualizada correctamente"
            );
            setPreguntaEditando(null);
        } finally {
            setGuardandoEdicion(false);
        }
    }

    // =========================================================================
    // PESTAÑA DE MEMBRESÍAS
    // =========================================================================
    if (subTabActiva === "ms_membresias") {
        return (
            <div className="space-y-6">
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                    <div className="flex items-center gap-2">
                        <Crown className="h-5 w-5 text-zinc-900" />
                        <h3 className="text-base font-extrabold">
                            Crear o Editar Planes de Suscripción / Membresía (Normal 1 mes,
                            Cartón 3 meses, Premium 1 año...)
                        </h3>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Código Identificador Único
                            </label>
                            <input
                                placeholder="Ej: normal-1m, carton-3m, premium-1a"
                                value={formMembresia.codigo}
                                onChange={(e) =>
                                    setFormMembresia({ ...formMembresia, codigo: e.target.value })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Nombre Visible de la Membresía
                            </label>
                            <input
                                placeholder="Ej: Membresía Cartón (3 Meses)"
                                value={formMembresia.nombre}
                                onChange={(e) =>
                                    setFormMembresia({ ...formMembresia, nombre: e.target.value })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Precio de la Membresía (S/)
                            </label>
                            <input
                                type="number"
                                value={formMembresia.precio}
                                onChange={(e) =>
                                    setFormMembresia({
                                        ...formMembresia,
                                        precio: Number(e.target.value),
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-extrabold"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Vigencia en Días (Ej: 30, 90, 365, 730)
                            </label>
                            <input
                                type="number"
                                value={formMembresia.duracionDias}
                                onChange={(e) =>
                                    setFormMembresia({
                                        ...formMembresia,
                                        duracionDias: Number(e.target.value),
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Etiqueta de Tiempo Visible
                            </label>
                            <input
                                placeholder="Ej: 3 meses de acceso"
                                value={formMembresia.etiquetaDuracionTexto}
                                onChange={(e) =>
                                    setFormMembresia({
                                        ...formMembresia,
                                        etiquetaDuracionTexto: e.target.value,
                                    })
                                }
                                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                            />
                        </div>

                        <div className="sm:col-span-2 lg:col-span-3">
                            <DropzoneArchivo
                                label="Imagen de Portada de la Membresía"
                                carpeta="membresias"
                                accept="image/*"
                                valorActual={formMembresia.imagenPortada}
                                onChangeUrl={(url) =>
                                    setFormMembresia({ ...formMembresia, imagenPortada: url })
                                }
                            />
                        </div>
                    </div>

                    <textarea
                        rows={2}
                        placeholder="Descripción de beneficios de esta membresía..."
                        value={formMembresia.descripcion}
                        onChange={(e) =>
                            setFormMembresia({
                                ...formMembresia,
                                descripcion: e.target.value,
                            })
                        }
                        className="w-full rounded-lg border border-zinc-300 p-3 text-xs"
                    />

                    <button
                        type="button"
                        onClick={() =>
                            onEjecutarAccion(
                                "GUARDAR_MEMBRESIA",
                                formMembresia,
                                "Plan de Membresía guardado correctamente"
                            )
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Guardar Plan de Membresía</span>
                    </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    {membresias.map((m) => (
                        <div
                            key={m.id}
                            className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm flex flex-col justify-between"
                        >
                            <div>
                                <span className="inline-block rounded bg-zinc-100 px-2.5 py-0.5 text-[10px] font-mono font-bold">
                                    {m.codigo}
                                </span>
                                <h4 className="text-base font-extrabold mt-2">{m.nombre}</h4>
                                <div className="text-xl font-extrabold mt-1">
                                    S/ {Number(m.precio).toFixed(2)}{" "}
                                    <span className="text-xs font-normal text-zinc-500">
                                        / {m.duracionDias} días ({m.etiquetaDuracionTexto})
                                    </span>
                                </div>
                                <p className="text-xs text-zinc-600 mt-2">{m.descripcion}</p>
                            </div>

                            <div className="mt-4 flex gap-3 border-t border-zinc-100 pt-3 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setFormMembresia({
                                            codigo: m.codigo,
                                            nombre: m.nombre,
                                            etiquetaDuracionTexto: m.etiquetaDuracionTexto,
                                            imagenPortada: m.imagenPortada || "",
                                            descripcion: m.descripcion || "",
                                            precio: Number(m.precio),
                                            duracionDias: m.duracionDias,
                                        })
                                    }
                                    className="inline-flex items-center gap-1 underline"
                                >
                                    <Edit3 className="h-3.5 w-3.5" />
                                    <span>Editar</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onEjecutarAccion(
                                            "ELIMINAR_MEMBRESIA",
                                            { id: m.id },
                                            "Membresía eliminada"
                                        )
                                    }
                                    className="inline-flex items-center gap-1 text-red-600 hover:underline"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Eliminar</span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // =========================================================================
    // PESTAÑA DE SIMULADORES OECE + PREVISUALIZADOR CSV + EDITOR DE PREGUNTAS
    // =========================================================================
    return (
        <div className="space-y-6">
            {/* 1. CONFIGURACIÓN DEL SIMULADOR */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <ClipboardCheck className="h-5 w-5 text-zinc-900" />
                        <h3 className="text-base font-extrabold">
                            {formSimulador.id
                                ? `Editando Simulador: ${formSimulador.nombre}`
                                : "1. Configurar Simulador (Precio Individual, Mostrar en Página, Vincular a Suscripciones y Cursos)"}
                        </h3>
                    </div>
                    {formSimulador.id && (
                        <button
                            type="button"
                            onClick={limpiarFormularioSimulador}
                            className="text-xs font-bold underline"
                        >
                            Cancelar edición
                        </button>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                        <label className="block text-xs font-bold mb-1">
                            Código Único del Simulador
                        </label>
                        <input
                            value={formSimulador.codigo}
                            onChange={(e) =>
                                setFormSimulador({ ...formSimulador, codigo: e.target.value })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <label className="block text-xs font-bold mb-1">
                            Nombre Completo del Simulador
                        </label>
                        <input
                            placeholder="Ej: Simulador Oficial Examen OECE - Ley N° 32069"
                            value={formSimulador.nombre}
                            onChange={(e) =>
                                setFormSimulador({ ...formSimulador, nombre: e.target.value })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold mb-1">Nivel</label>
                        <select
                            value={formSimulador.nivel}
                            onChange={(e) =>
                                setFormSimulador({ ...formSimulador, nivel: e.target.value })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-bold"
                        >
                            <option value="BASICO">BÁSICO</option>
                            <option value="PLUS">PLUS</option>
                            <option value="PREMIUM">PREMIUM</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold mb-1">
                            Preguntas Habilitadas
                        </label>
                        <input
                            type="number"
                            value={formSimulador.cantidadPreguntasHabilitadas}
                            onChange={(e) =>
                                setFormSimulador({
                                    ...formSimulador,
                                    cantidadPreguntasHabilitadas: Number(e.target.value),
                                })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold mb-1">
                            Días de Vigencia
                        </label>
                        <input
                            type="number"
                            value={formSimulador.duracionDiasVigencia}
                            onChange={(e) =>
                                setFormSimulador({
                                    ...formSimulador,
                                    duracionDiasVigencia: Number(e.target.value),
                                })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold mb-1">
                            Intentos Permitidos
                        </label>
                        <input
                            type="number"
                            value={formSimulador.intentosMaximosSimulacro}
                            onChange={(e) =>
                                setFormSimulador({
                                    ...formSimulador,
                                    intentosMaximosSimulacro: Number(e.target.value),
                                })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold mb-1">
                            Preguntas en Demo (Inicio)
                        </label>
                        <input
                            type="number"
                            value={formSimulador.cantidadPreguntasDemo}
                            onChange={(e) =>
                                setFormSimulador({
                                    ...formSimulador,
                                    cantidadPreguntasDemo: Number(e.target.value),
                                })
                            }
                            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                        />
                    </div>
                </div>

                {/* CHECK 1: MOSTRAR EN LA PÁGINA Y PRECIO DE VENTA APARTE */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-6 text-xs font-extrabold">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formSimulador.visibleEnInicio}
                                onChange={(e) =>
                                    setFormSimulador({
                                        ...formSimulador,
                                        visibleEnInicio: e.target.checked,
                                    })
                                }
                            />
                            <span>Mostrar en la Página Principal</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formSimulador.permiteVentaIndividual}
                                onChange={(e) =>
                                    setFormSimulador({
                                        ...formSimulador,
                                        permiteVentaIndividual: e.target.checked,
                                    })
                                }
                            />
                            <span>Se puede vender aparte en la página (Poner Precio)</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formSimulador.habilitarDemoEnInicio}
                                onChange={(e) =>
                                    setFormSimulador({
                                        ...formSimulador,
                                        habilitarDemoEnInicio: e.target.checked,
                                    })
                                }
                            />
                            <span>Habilitar Demo Gratuita en Inicio</span>
                        </label>
                    </div>

                    {formSimulador.permiteVentaIndividual && (
                        <div className="flex flex-wrap items-center gap-4 pt-2 pl-6">
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    Precio del Simulador (S/):
                                </label>
                                <input
                                    type="number"
                                    value={formSimulador.precio}
                                    onChange={(e) =>
                                        setFormSimulador({
                                            ...formSimulador,
                                            precio: Number(e.target.value),
                                        })
                                    }
                                    className="w-36 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-extrabold"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    Precio Oferta (Opcional S/):
                                </label>
                                <input
                                    type="number"
                                    placeholder="Opcional"
                                    value={formSimulador.precioOferta}
                                    onChange={(e) =>
                                        setFormSimulador({
                                            ...formSimulador,
                                            precioOferta: e.target.value,
                                        })
                                    }
                                    className="w-36 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* CHECK 2: VINCULAR A SUSCRIPCIONES / MEMBRESÍAS */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={formSimulador.vincularASuscripciones}
                            onChange={(e) =>
                                setFormSimulador({
                                    ...formSimulador,
                                    vincularASuscripciones: e.target.checked,
                                    membresiasIds: e.target.checked
                                        ? formSimulador.membresiasIds
                                        : [],
                                })
                            }
                        />
                        <span>Vincular este Simulador a alguna Suscripción / Membresía</span>
                    </label>

                    {formSimulador.vincularASuscripciones && (
                        <div className="pl-6 flex flex-wrap gap-3">
                            {membresias.map((m) => (
                                <label
                                    key={m.id}
                                    className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={formSimulador.membresiasIds.includes(m.id)}
                                        onChange={() =>
                                            setFormSimulador({
                                                ...formSimulador,
                                                membresiasIds: toggleIdEnArray(
                                                    formSimulador.membresiasIds,
                                                    m.id
                                                ),
                                            })
                                        }
                                    />
                                    <span>
                                        {m.nombre} (S/ {Number(m.precio).toFixed(0)})
                                    </span>
                                </label>
                            ))}
                        </div>
                    )}
                </div>

                {/* CHECK 3: VINCULAR A CURSOS */}
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                    <label className="flex items-center gap-2 text-xs font-extrabold cursor-pointer">
                        <input
                            type="checkbox"
                            checked={formSimulador.permitirVincularACursos}
                            onChange={(e) =>
                                setFormSimulador({
                                    ...formSimulador,
                                    permitirVincularACursos: e.target.checked,
                                    cursosIds: e.target.checked ? formSimulador.cursosIds : [],
                                })
                            }
                        />
                        <span>Vincular este Simulador a Cursos</span>
                    </label>

                    {formSimulador.permitirVincularACursos && (
                        <div className="pl-6 flex flex-wrap gap-3">
                            {cursos.map((c) => (
                                <label
                                    key={c.id}
                                    className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={formSimulador.cursosIds.includes(c.id)}
                                        onChange={() =>
                                            setFormSimulador({
                                                ...formSimulador,
                                                cursosIds: toggleIdEnArray(
                                                    formSimulador.cursosIds,
                                                    c.id
                                                ),
                                            })
                                        }
                                    />
                                    <span>
                                        [{c.codigoInterno}] {c.titulo}
                                    </span>
                                </label>
                            ))}
                        </div>
                    )}
                </div>

                <DropzoneArchivo
                    label="Imagen de Portada del Simulador"
                    carpeta="cursos"
                    accept="image/*"
                    valorActual={formSimulador.imagenPortada}
                    onChangeUrl={(url) =>
                        setFormSimulador({ ...formSimulador, imagenPortada: url })
                    }
                />

                <button
                    type="button"
                    onClick={async () => {
                        await onEjecutarAccion(
                            "GUARDAR_SIMULADOR_OECE",
                            formSimulador,
                            formSimulador.id
                                ? "Simulador actualizado"
                                : "Simulador creado correctamente"
                        );
                        limpiarFormularioSimulador();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-6 py-3 text-xs font-extrabold text-white hover:bg-zinc-800"
                >
                    <Plus className="h-4 w-4" />
                    <span>
                        {formSimulador.id
                            ? "Guardar Cambios del Simulador"
                            : "Guardar Simulador"}
                    </span>
                </button>
            </div>

            {/* LISTA DE SIMULADORES */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                <h4 className="text-sm font-extrabold">
                    Simuladores Registrados ({simuladores.length})
                </h4>
                <div className="grid gap-4 md:grid-cols-2">
                    {simuladores.map((sim) => {
                        const totalEnBanco =
                            sim.evaluacionesSimulacro?.reduce(
                                (acc: number, ev: any) => acc + (ev.preguntas?.length || 0),
                                0
                            ) || 0;
                        const esSeleccionado = sim.id === simuladorActivoId;

                        return (
                            <div
                                key={sim.id}
                                className={`rounded-2xl border p-5 flex flex-col justify-between space-y-3 transition ${esSeleccionado
                                        ? "border-zinc-950 bg-white shadow-md"
                                        : "border-zinc-200 bg-zinc-50"
                                    }`}
                            >
                                <div>
                                    <div className="flex justify-between items-center">
                                        <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                            {sim.codigo}
                                        </span>
                                        <span className="text-xs font-extrabold">
                                            S/ {Number(sim.precio).toFixed(2)} •{" "}
                                            {sim.visibleEnInicio ? "Visible en Página" : "Oculto"}
                                        </span>
                                    </div>
                                    <h5 className="font-extrabold text-sm mt-2">{sim.nombre}</h5>
                                    <p className="text-xs text-zinc-600 mt-1">
                                        {sim.cantidadPreguntasHabilitadas} preg. habilitadas •{" "}
                                        <strong>{totalEnBanco} cargadas en banco</strong>
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-4 border-t border-zinc-200 pt-3 text-xs font-bold">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSimuladorDestinoExcelId(sim.id);
                                            setPreguntaEditando(null);
                                        }}
                                        className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1 text-[11px] font-extrabold text-white"
                                    >
                                        <Eye className="h-3.5 w-3.5 text-amber-400" />
                                        <span>Gestionar Preguntas ({totalEnBanco})</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormSimulador({
                                                id: sim.id,
                                                codigo: sim.codigo,
                                                nombre: sim.nombre,
                                                nivel: sim.nivel,
                                                imagenPortada: sim.imagenPortada || "",
                                                descripcion: sim.descripcion || "",
                                                permiteVentaIndividual:
                                                    sim.permiteVentaIndividual ?? true,
                                                precio: Number(sim.precio),
                                                precioOferta: sim.precioOferta
                                                    ? String(sim.precioOferta)
                                                    : "",
                                                visibleEnInicio: sim.visibleEnInicio ?? true,
                                                duracionDiasVigencia: sim.duracionDiasVigencia,
                                                intentosMaximosSimulacro: sim.intentosMaximosSimulacro,
                                                cantidadPreguntasHabilitadas:
                                                    sim.cantidadPreguntasHabilitadas,
                                                habilitarDemoEnInicio: sim.habilitarDemoEnInicio,
                                                cantidadPreguntasDemo: sim.cantidadPreguntasDemo,
                                                vincularASuscripciones:
                                                    (sim.membresiasDondeSeIncluye?.length || 0) > 0,
                                                membresiasIds:
                                                    sim.membresiasDondeSeIncluye?.map(
                                                        (m: any) => m.planSuscripcionId
                                                    ) || [],
                                                permitirVincularACursos:
                                                    sim.permitirVincularACursos ?? true,
                                                cursosIds:
                                                    sim.cursosVinculados?.map((c: any) => c.cursoId) || [],
                                            })
                                        }
                                        className="inline-flex items-center gap-1 underline"
                                    >
                                        <Edit3 className="h-3.5 w-3.5" />
                                        <span>Editar</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            onEjecutarAccion(
                                                "ELIMINAR_SIMULADOR",
                                                { id: sim.id },
                                                "Simulador eliminado"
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

            {/* 2. IMPORTAR CSV CON VISTA PREVIA EDITABLE Y BOTÓN GUARDAR PREGUNTAS */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h4 className="text-sm font-extrabold">
                            2. Cargar Preguntas desde CSV (Con Vista Previa y Edición antes de
                            Guardar)
                        </h4>
                        <p className="text-xs text-zinc-500">
                            Selecciona el archivo CSV, revisa o corrige cada pregunta en
                            pantalla y luego haz clic en «Guardar Preguntas».
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={descargarPlantillaPreguntasCSV}
                        className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2 text-xs font-extrabold hover:bg-zinc-100"
                    >
                        <Download className="h-4 w-4" />
                        <span>1. Descargar Plantilla CSV</span>
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    <select
                        value={simuladorActivoId}
                        onChange={(e) => {
                            setSimuladorDestinoExcelId(e.target.value);
                            setPreguntaEditando(null);
                        }}
                        className="rounded-lg border border-zinc-300 px-3 py-2 text-xs font-bold"
                    >
                        <option value="">-- 2. Elegir Simulador Destino --</option>
                        {simuladores.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.nombre}
                            </option>
                        ))}
                    </select>

                    <label className="cursor-pointer inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800">
                        <Upload className="h-4 w-4 text-amber-400" />
                        <span>3. Seleccionar CSV para Previsualizar</span>
                        <input
                            type="file"
                            accept=".csv,.tsv,.txt,text/csv"
                            onChange={manejarCargaArchivoCsv}
                            className="hidden"
                        />
                    </label>
                </div>

                {errorCsv && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-800">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{errorCsv}</span>
                    </div>
                )}

                {/* PANEL DE VISTA PREVIA DEL CSV ANTES DE GUARDAR */}
                {preguntasPreview.length > 0 && (
                    <div className="rounded-2xl border-2 border-zinc-950 bg-zinc-50 p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
                            <div>
                                <div className="text-xs font-extrabold text-zinc-950">
                                    Vista Previa lista:{" "}
                                    <span className="font-mono text-zinc-600">
                                        {nombreArchivoCsv}
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-2 mt-1 text-[11px] font-bold">
                                    <span className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        {preguntasPreview.length} preguntas detectadas
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-amber-900">
                                        <Sparkles className="h-3.5 w-3.5" />
                                        {preguntasPreview.filter((p) => p.esPreguntaDemo).length} en
                                        Demo
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPreguntasPreview([]);
                                        setNombreArchivoCsv("");
                                    }}
                                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold hover:bg-zinc-100"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Descartar</span>
                                </button>

                                <button
                                    type="button"
                                    disabled={guardandoLote || !simuladorActivoId}
                                    onClick={guardarPreguntasDesdePreview}
                                    className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2 text-xs font-extrabold text-white shadow hover:bg-zinc-800 disabled:opacity-40"
                                >
                                    <Save className="h-4 w-4 text-amber-400" />
                                    <span>
                                        {guardandoLote
                                            ? "Guardando..."
                                            : `Guardar ${preguntasPreview.length} Preguntas`}
                                    </span>
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[480px] overflow-y-auto space-y-3 pr-1">
                            {preguntasPreview.map((p, idx) => (
                                <div
                                    key={p._tempId}
                                    className="rounded-xl border border-zinc-200 bg-white p-4 space-y-3 text-xs"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-2 flex-1">
                                            <span className="rounded bg-zinc-950 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                #{idx + 1}
                                            </span>
                                            <input
                                                value={p.enunciado}
                                                onChange={(e) =>
                                                    actualizarPreview(p._tempId, {
                                                        enunciado: e.target.value,
                                                    })
                                                }
                                                className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 font-bold"
                                                placeholder="Enunciado de la pregunta"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                actualizarPreview(p._tempId, {
                                                    esPreguntaDemo: !p.esPreguntaDemo,
                                                })
                                            }
                                            className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-extrabold ${p.esPreguntaDemo
                                                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                                                    : "border-zinc-300 bg-zinc-50 text-zinc-600"
                                                }`}
                                        >
                                            {p.esPreguntaDemo ? "★ En Demo" : "Marcar Demo"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setPreguntasPreview((prev) =>
                                                    prev.filter((item) => item._tempId !== p._tempId)
                                                )
                                            }
                                            title="Quitar de la subida"
                                            className="shrink-0 rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>

                                    {/* Alternativas editables + clic en la letra para marcar correcta */}
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        {(["A", "B", "C", "D"] as const).map((letra) => {
                                            const campo = `opcion${letra}` as
                                                | "opcionA"
                                                | "opcionB"
                                                | "opcionC"
                                                | "opcionD";
                                            const esCorrecta = p.correcta === letra;
                                            return (
                                                <div
                                                    key={letra}
                                                    className={`flex items-center gap-2 rounded-lg border p-1.5 ${esCorrecta
                                                            ? "border-emerald-500 bg-emerald-50"
                                                            : "border-zinc-200 bg-zinc-50"
                                                        }`}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            actualizarPreview(p._tempId, { correcta: letra })
                                                        }
                                                        title="Clic para marcar como respuesta correcta"
                                                        className={`h-7 w-7 shrink-0 rounded font-extrabold text-[11px] ${esCorrecta
                                                                ? "bg-emerald-600 text-white"
                                                                : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300"
                                                            }`}
                                                    >
                                                        {letra}
                                                    </button>
                                                    <input
                                                        value={p[campo]}
                                                        onChange={(e) =>
                                                            actualizarPreview(p._tempId, {
                                                                [campo]: e.target.value,
                                                            })
                                                        }
                                                        className="w-full bg-transparent text-xs focus:outline-none"
                                                        placeholder={`Alternativa ${letra}`}
                                                    />
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="grid gap-2 sm:grid-cols-3">
                                        <input
                                            value={p.categoriaTematica}
                                            onChange={(e) =>
                                                actualizarPreview(p._tempId, {
                                                    categoriaTematica: e.target.value,
                                                })
                                            }
                                            placeholder="Tema / Categoría"
                                            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px]"
                                        />
                                        <input
                                            value={p.referenciaNormativa}
                                            onChange={(e) =>
                                                actualizarPreview(p._tempId, {
                                                    referenciaNormativa: e.target.value,
                                                })
                                            }
                                            placeholder="Base Legal / Norma"
                                            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px]"
                                        />
                                        <input
                                            value={p.explicacionSolucion}
                                            onChange={(e) =>
                                                actualizarPreview(p._tempId, {
                                                    explicacionSolucion: e.target.value,
                                                })
                                            }
                                            placeholder="Explicación / Sustento"
                                            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px]"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* 3. BANCO DE PREGUNTAS YA GUARDADAS EN BD (VER, EDITAR Y ELIMINAR) */}
            {simuladorActivo && (
                <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h4 className="text-sm font-extrabold">
                                3. Preguntas Guardadas en: {simuladorActivo.nombre} (
                                {preguntasGuardadas.length})
                            </h4>
                            <p className="text-xs text-zinc-500">
                                Edita cualquier enunciado, alternativa, respuesta correcta o
                                estado Demo después de haberlas subido.
                            </p>
                        </div>

                        <div className="relative w-full sm:w-72">
                            <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-zinc-400" />
                            <input
                                value={busquedaBanco}
                                onChange={(e) => setBusquedaBanco(e.target.value)}
                                placeholder="Buscar pregunta o tema..."
                                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 pl-8 pr-3 py-1.5 text-xs"
                            />
                        </div>
                    </div>

                    {preguntasGuardadas.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-xs text-zinc-500">
                            Aún no hay preguntas guardadas en este simulador (o no coinciden
                            con tu búsqueda).
                        </div>
                    ) : (
                        <div className="max-h-[540px] overflow-y-auto space-y-3 pr-1">
                            {preguntasGuardadas.map((preg: any, idx: number) => {
                                const estaEditando = preguntaEditando?.id === preg.id;
                                const opcionesOrdenadas = [...(preg.opciones || [])].sort(
                                    (a: any, b: any) => (a.orden || 0) - (b.orden || 0)
                                );

                                if (estaEditando && preguntaEditando) {
                                    return (
                                        <div
                                            key={preg.id}
                                            className="rounded-2xl border-2 border-zinc-950 bg-zinc-50 p-4 space-y-3 text-xs"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-extrabold text-zinc-950">
                                                    Editando Pregunta #{idx + 1}
                                                </span>
                                                <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={preguntaEditando.esPreguntaDemo}
                                                        onChange={(e) =>
                                                            setPreguntaEditando({
                                                                ...preguntaEditando,
                                                                esPreguntaDemo: e.target.checked,
                                                            })
                                                        }
                                                    />
                                                    <span>Mostrar en Demo Gratuita</span>
                                                </label>
                                            </div>

                                            <textarea
                                                rows={2}
                                                value={preguntaEditando.enunciado}
                                                onChange={(e) =>
                                                    setPreguntaEditando({
                                                        ...preguntaEditando,
                                                        enunciado: e.target.value,
                                                    })
                                                }
                                                className="w-full rounded-lg border border-zinc-300 bg-white p-2.5 font-bold"
                                            />

                                            <div className="grid gap-2 sm:grid-cols-2">
                                                {(["A", "B", "C", "D"] as const).map((letra) => {
                                                    const campo = `opcion${letra}` as
                                                        | "opcionA"
                                                        | "opcionB"
                                                        | "opcionC"
                                                        | "opcionD";
                                                    const esCorrecta =
                                                        preguntaEditando.correcta === letra;
                                                    return (
                                                        <div
                                                            key={letra}
                                                            className={`flex items-center gap-2 rounded-lg border p-1.5 ${esCorrecta
                                                                    ? "border-emerald-500 bg-emerald-50"
                                                                    : "border-zinc-300 bg-white"
                                                                }`}
                                                        >
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPreguntaEditando({
                                                                        ...preguntaEditando,
                                                                        correcta: letra,
                                                                    })
                                                                }
                                                                title="Clic para marcar como correcta"
                                                                className={`h-7 w-7 shrink-0 rounded font-extrabold ${esCorrecta
                                                                        ? "bg-emerald-600 text-white"
                                                                        : "bg-zinc-200 text-zinc-700"
                                                                    }`}
                                                            >
                                                                {letra}
                                                            </button>
                                                            <input
                                                                value={preguntaEditando[campo]}
                                                                onChange={(e) =>
                                                                    setPreguntaEditando({
                                                                        ...preguntaEditando,
                                                                        [campo]: e.target.value,
                                                                    })
                                                                }
                                                                className="w-full bg-transparent focus:outline-none"
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="grid gap-2 sm:grid-cols-3">
                                                <input
                                                    value={preguntaEditando.categoriaTematica}
                                                    onChange={(e) =>
                                                        setPreguntaEditando({
                                                            ...preguntaEditando,
                                                            categoriaTematica: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Tema / Categoría"
                                                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5"
                                                />
                                                <input
                                                    value={preguntaEditando.referenciaNormativa}
                                                    onChange={(e) =>
                                                        setPreguntaEditando({
                                                            ...preguntaEditando,
                                                            referenciaNormativa: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Referencia Normativa"
                                                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5"
                                                />
                                                <input
                                                    value={preguntaEditando.explicacionSolucion}
                                                    onChange={(e) =>
                                                        setPreguntaEditando({
                                                            ...preguntaEditando,
                                                            explicacionSolucion: e.target.value,
                                                        })
                                                    }
                                                    placeholder="Explicación / Sustento"
                                                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5"
                                                />
                                            </div>

                                            <div className="flex justify-end gap-2 pt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreguntaEditando(null)}
                                                    className="rounded-xl border border-zinc-300 bg-white px-4 py-2 font-bold hover:bg-zinc-100"
                                                >
                                                    Cancelar
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={guardandoEdicion}
                                                    onClick={guardarEdicionPregunta}
                                                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 font-extrabold text-white hover:bg-zinc-800 disabled:opacity-50"
                                                >
                                                    <Save className="h-3.5 w-3.5 text-amber-400" />
                                                    <span>
                                                        {guardandoEdicion
                                                            ? "Guardando..."
                                                            : "Guardar Cambios"}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                }

                                return (
                                    <div
                                        key={preg.id}
                                        className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-2.5 text-xs"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="space-y-1 flex-1">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                                        #{idx + 1}
                                                    </span>
                                                    {preg.esPreguntaDemo && (
                                                        <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-zinc-950">
                                                            DEMO
                                                        </span>
                                                    )}
                                                    <span className="text-[11px] font-semibold text-zinc-500">
                                                        {preg.categoriaTematica || "General"}
                                                        {preg.referenciaNormativa
                                                            ? ` • ${preg.referenciaNormativa}`
                                                            : ""}
                                                    </span>
                                                </div>
                                                <p className="font-extrabold text-zinc-950 leading-snug">
                                                    {preg.enunciado}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0 font-bold">
                                                <button
                                                    type="button"
                                                    onClick={() => abrirEdicionPreguntaGuardada(preg)}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-[11px] hover:bg-zinc-100"
                                                >
                                                    <Edit3 className="h-3.5 w-3.5" />
                                                    <span>Editar</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (confirm("¿Eliminar esta pregunta del banco?")) {
                                                            onEjecutarAccion(
                                                                "ELIMINAR_PREGUNTA",
                                                                { id: preg.id },
                                                                "Pregunta eliminada del simulador"
                                                            );
                                                        }
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] text-red-600 hover:bg-red-50"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    <span>Eliminar</span>
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid gap-1.5 sm:grid-cols-2">
                                            {opcionesOrdenadas.map((op: any) => (
                                                <div
                                                    key={op.id}
                                                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${op.esCorrecta
                                                            ? "border-emerald-400 bg-emerald-50 text-emerald-950 font-bold"
                                                            : "border-zinc-200 bg-white text-zinc-700"
                                                        }`}
                                                >
                                                    <strong className="mr-1">{op.letraOpcion}.</strong>
                                                    {op.textoOpcion}
                                                </div>
                                            ))}
                                        </div>

                                        {preg.explicacionSolucion && (
                                            <div className="rounded-lg bg-white border border-zinc-200 px-2.5 py-1.5 text-[11px] text-zinc-600">
                                                <strong>Sustento:</strong> {preg.explicacionSolucion}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}