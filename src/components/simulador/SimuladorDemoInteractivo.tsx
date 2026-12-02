// src/components/simulador/SimuladorDemoInteractivo.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
    Clock,
    CheckCircle2,
    XCircle,
    ChevronRight,
    ChevronLeft,
    RotateCcw,
    Sparkles,
    BookOpen,
    Award,
    Lock,
    ArrowLeft,
    AlertCircle,
} from "lucide-react";

export interface OpcionDemo {
    id: string;
    letraOpcion: string;
    textoOpcion: string;
    esCorrecta: boolean;
}

export interface PreguntaDemo {
    id: string;
    enunciado: string;
    categoriaTematica: string;
    referenciaNormativa: string;
    explicacionSolucion: string;
    opciones: OpcionDemo[];
}

export interface SimuladorDemoData {
    id: string;
    codigo: string;
    nombre: string;
    nivel: string;
    descripcion: string;
    precio: number;
    precioOferta: number | null;
    cantidadPreguntasHabilitadas: number;
    cantidadPreguntasDemo: number;
    totalPreguntasEnBanco: number;
}

interface Props {
    simulador: SimuladorDemoData;
    preguntas: PreguntaDemo[];
}

export default function SimuladorDemoInteractivo({
    simulador,
    preguntas,
}: Props) {
    const [indiceActual, setIndiceActual] = useState(0);
    const [respuestas, setRespuestas] = useState<Record<string, string>>({});
    const [finalizado, setFinalizado] = useState(false);
    const [segundosTranscurridos, setSegundosTranscurridos] = useState(0);

    useEffect(() => {
        if (finalizado || preguntas.length === 0) return;
        const timer = setInterval(() => {
            setSegundosTranscurridos((s) => s + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [finalizado, preguntas.length]);

    const formatearTiempo = (totalSeg: number) => {
        const min = Math.floor(totalSeg / 60);
        const seg = totalSeg % 60;
        return `${String(min).padStart(2, "0")}:${String(seg).padStart(2, "0")}`;
    };

    if (preguntas.length === 0) {
        return (
            <div className="mx-auto max-w-2xl rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <AlertCircle className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-extrabold text-zinc-950">
                    Aún no hay preguntas cargadas en {simulador.nombre}
                </h2>
                <p className="text-sm text-zinc-600">
                    Sube las preguntas desde el panel administrativo en{" "}
                    <strong>Membresías y Simuladores → Simuladores OECE</strong> para
                    activar esta demo interactiva.
                </p>
                <div className="pt-2">
                    <Link
                        href="/simulador-oece"
                        className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Volver a Simuladores</span>
                    </Link>
                </div>
            </div>
        );
    }

    const preguntaActual = preguntas[indiceActual];
    const respondidasCount = Object.keys(respuestas).length;
    const progresoPct = Math.round(((indiceActual + 1) / preguntas.length) * 100);

    const calcularResultado = () => {
        let correctas = 0;
        for (const p of preguntas) {
            const elegidaId = respuestas[p.id];
            const opCorrecta = p.opciones.find((o) => o.esCorrecta);
            if (elegidaId && opCorrecta && elegidaId === opCorrecta.id) {
                correctas++;
            }
        }
        const porcentaje = Math.round((correctas / preguntas.length) * 100);
        return { correctas, porcentaje };
    };

    const reiniciarDemo = () => {
        setRespuestas({});
        setIndiceActual(0);
        setSegundosTranscurridos(0);
        setFinalizado(false);
    };

    if (finalizado) {
        const { correctas, porcentaje } = calcularResultado();
        const aprobado = porcentaje >= 70;
        const precioFinal = simulador.precioOferta ?? simulador.precio;

        return (
            <div className="mx-auto max-w-4xl space-y-6">
                <div className="rounded-3xl border border-zinc-200 bg-zinc-950 p-6 sm:p-8 text-white shadow-xl">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-extrabold text-amber-300">
                                <Award className="h-3.5 w-3.5" />
                                <span>RESULTADO DE DEMO GRATUITA</span>
                            </span>
                            <h2 className="text-xl sm:text-2xl font-extrabold">
                                {simulador.nombre}
                            </h2>
                            <p className="text-xs sm:text-sm text-zinc-300">
                                Tiempo empleado:{" "}
                                <strong>{formatearTiempo(segundosTranscurridos)}</strong> •{" "}
                                {aprobado
                                    ? "¡Buen nivel! Estás listo para practicar con el banco completo."
                                    : "Revisa la retroalimentación normativa abajo para reforzar tus respuestas."}
                            </p>
                        </div>

                        <div className="flex items-center gap-4 rounded-2xl bg-white/10 px-5 py-3.5 border border-white/15">
                            <div className="text-center">
                                <div className="text-3xl font-black text-amber-400">
                                    {correctas}/{preguntas.length}
                                </div>
                                <div className="text-[11px] font-bold text-zinc-300">
                                    Aciertos
                                </div>
                            </div>
                            <div className="h-10 w-px bg-white/20" />
                            <div className="text-center">
                                <div
                                    className={`text-3xl font-black ${aprobado ? "text-emerald-400" : "text-red-400"
                                        }`}
                                >
                                    {porcentaje}%
                                </div>
                                <div className="text-[11px] font-bold text-zinc-300">
                                    Precisión
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/5 border border-white/10 p-4">
                        <div className="flex items-center gap-3 text-xs sm:text-sm">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400 text-zinc-950">
                                <Lock className="h-5 w-5" />
                            </div>
                            <div>
                                <div className="font-extrabold">
                                    Desbloquea las {simulador.cantidadPreguntasHabilitadas}{" "}
                                    preguntas oficiales
                                </div>
                                <div className="text-xs text-zinc-300">
                                    Modo examen cronometrado, intentos múltiples y análisis por
                                    tema desde{" "}
                                    <strong className="text-amber-300">
                                        S/ {precioFinal.toFixed(2)}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={reiniciarDemo}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/10"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reintentar Demo</span>
                            </button>
                            <Link
                                href={`/checkout?simulacro=${encodeURIComponent(
                                    simulador.codigo
                                )}`}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-amber-300"
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Adquirir Simulador Completo</span>
                            </Link>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-base font-extrabold text-zinc-950">
                        Revisión y Sustento Normativo
                    </h3>

                    {preguntas.map((p, idx) => {
                        const elegidaId = respuestas[p.id];
                        const opCorrecta = p.opciones.find((o) => o.esCorrecta);
                        const acerto = Boolean(
                            elegidaId && opCorrecta && elegidaId === opCorrecta.id
                        );

                        return (
                            <div
                                key={p.id}
                                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm space-y-3"
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-lg bg-zinc-950 px-2.5 py-0.5 text-xs font-extrabold text-white">
                                            Pregunta {idx + 1}
                                        </span>
                                        <span className="rounded-lg bg-zinc-100 px-2.5 py-0.5 text-[11px] font-bold text-zinc-600">
                                            {p.categoriaTematica}
                                        </span>
                                    </div>

                                    {acerto ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            <span>Correcta</span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-extrabold text-red-800">
                                            <XCircle className="h-3.5 w-3.5" />
                                            <span>{elegidaId ? "Incorrecta" : "Sin responder"}</span>
                                        </span>
                                    )}
                                </div>

                                <p className="text-sm font-extrabold text-zinc-950 leading-relaxed">
                                    {p.enunciado}
                                </p>

                                <div className="grid gap-2 sm:grid-cols-2">
                                    {p.opciones.map((op) => {
                                        const fueElegida = elegidaId === op.id;
                                        let estilo = "border-zinc-200 bg-zinc-50 text-zinc-700";

                                        if (op.esCorrecta) {
                                            estilo =
                                                "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold";
                                        } else if (fueElegida && !op.esCorrecta) {
                                            estilo = "border-red-400 bg-red-50 text-red-900 font-bold";
                                        }

                                        return (
                                            <div
                                                key={op.id}
                                                className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${estilo}`}
                                            >
                                                <span className="font-extrabold shrink-0">
                                                    {op.letraOpcion}.
                                                </span>
                                                <span>{op.textoOpcion}</span>
                                            </div>
                                        );
                                    })}
                                </div>

                                {(p.referenciaNormativa || p.explicacionSolucion) && (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-zinc-800 space-y-1">
                                        {p.referenciaNormativa && (
                                            <div className="flex items-center gap-1.5 font-extrabold text-amber-950">
                                                <BookOpen className="h-3.5 w-3.5" />
                                                <span>Base Legal: {p.referenciaNormativa}</span>
                                            </div>
                                        )}
                                        {p.explicacionSolucion && (
                                            <p className="text-zinc-700 leading-relaxed">
                                                {p.explicacionSolucion}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-4 shadow-sm">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-zinc-950">
                            DEMO GRATUITA
                        </span>
                        <span className="text-xs font-mono font-bold text-zinc-500">
                            {simulador.codigo}
                        </span>
                    </div>
                    <h1 className="text-base sm:text-lg font-extrabold text-zinc-950 mt-0.5">
                        {simulador.nombre}
                    </h1>
                </div>

                <div className="flex items-center gap-3">
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-extrabold text-zinc-900">
                        <Clock className="h-4 w-4 text-zinc-600" />
                        <span>{formatearTiempo(segundosTranscurridos)}</span>
                    </div>
                    <div className="rounded-xl bg-zinc-950 px-3 py-2 text-xs font-extrabold text-white">
                        {indiceActual + 1} / {preguntas.length}
                    </div>
                </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                <div
                    className="h-full rounded-full bg-zinc-950 transition-all duration-300"
                    style={{ width: `${progresoPct}%` }}
                />
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-lg bg-zinc-100 px-3 py-1 font-bold text-zinc-700">
                        Tema: {preguntaActual.categoriaTematica}
                    </span>
                    {preguntaActual.referenciaNormativa && (
                        <span className="text-[11px] font-semibold text-zinc-500">
                            Ref.: {preguntaActual.referenciaNormativa}
                        </span>
                    )}
                </div>

                <h2 className="text-base sm:text-lg font-extrabold text-zinc-950 leading-relaxed">
                    {indiceActual + 1}. {preguntaActual.enunciado}
                </h2>

                <div className="space-y-3">
                    {preguntaActual.opciones.map((op) => {
                        const seleccionada = respuestas[preguntaActual.id] === op.id;
                        return (
                            <button
                                key={op.id}
                                type="button"
                                onClick={() =>
                                    setRespuestas((prev) => ({
                                        ...prev,
                                        [preguntaActual.id]: op.id,
                                    }))
                                }
                                className={`flex w-full items-start gap-3 rounded-2xl border-2 p-4 text-left text-sm transition ${seleccionada
                                        ? "border-zinc-950 bg-zinc-950 text-white shadow-md"
                                        : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50"
                                    }`}
                            >
                                <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${seleccionada
                                            ? "bg-amber-400 text-zinc-950"
                                            : "bg-zinc-100 text-zinc-800"
                                        }`}
                                >
                                    {op.letraOpcion}
                                </span>
                                <span className="pt-0.5 leading-snug">{op.textoOpcion}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-5">
                    <button
                        type="button"
                        disabled={indiceActual === 0}
                        onClick={() => setIndiceActual((i) => Math.max(0, i - 1))}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 px-4 py-2.5 text-xs font-extrabold text-zinc-800 hover:bg-zinc-100 disabled:opacity-40"
                    >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Anterior</span>
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {preguntas.map((p, i) => {
                            const yaRespondida = Boolean(respuestas[p.id]);
                            const esActual = i === indiceActual;
                            return (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setIndiceActual(i)}
                                    className={`h-8 w-8 rounded-lg text-xs font-extrabold transition ${esActual
                                            ? "bg-zinc-950 text-amber-400 ring-2 ring-amber-400"
                                            : yaRespondida
                                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                                        }`}
                                >
                                    {i + 1}
                                </button>
                            );
                        })}
                    </div>

                    {indiceActual < preguntas.length - 1 ? (
                        <button
                            type="button"
                            onClick={() =>
                                setIndiceActual((i) => Math.min(preguntas.length - 1, i + 1))
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-zinc-800"
                        >
                            <span>Siguiente</span>
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setFinalizado(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-zinc-950 hover:bg-amber-300 shadow-sm"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                Finalizar y Ver Nota ({respondidasCount}/{preguntas.length})
                            </span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}