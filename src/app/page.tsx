// src/app/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cargarDatosPublicosSitio } from "@/lib/publico/cargarDatosPublicos";
import HeaderPublico from "@/components/home/HeaderPublico";
import FooterPublico from "@/components/home/FooterPublico";
import HeroSliderPortada from "@/components/home/HeroSliderPortada";
import BotonesFlotantesAyuda from "@/components/home/BotonesFlotantesAyuda";
import VerificadorCertificado from "@/components/certificados/VerificadorCertificado";
import CatalogoInteractivoLanding from "@/components/home/CatalogoInteractivoLanding";
import {
  ShieldCheck,
  CheckCircle,
  ClipboardCheck,
  MessageCircle,
  ArrowRight,
  Settings,
  Sparkles,
  BookOpen,
  KeyRound,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams?: {
    vista?: string;
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const verComoPublico = searchParams?.vista === "publica";

  // 1. Verificación de sesión, onboarding y redirección por rol
  const session = await getServerSession(authOptions);
  let usuarioActual: {
    id: string;
    rol: string;
    perfilCompletado: boolean;
    dni: string | null;
    nombres: string | null;
    apellidos: string | null;
    email: string;
  } | null = null;

  if (session?.user?.email) {
    try {
      usuarioActual = await prisma.user.findUnique({
        where: { email: session.user.email },
        select: {
          id: true,
          rol: true,
          perfilCompletado: true,
          dni: true,
          nombres: true,
          apellidos: true,
          email: true,
        },
      });
    } catch {
      usuarioActual = null;
    }

    if (usuarioActual && !verComoPublico) {
      if (usuarioActual.rol === "ADMINISTRADOR") {
        redirect("/admin/configuracion");
      }

      const faltaDatosCertificado =
        !usuarioActual.perfilCompletado ||
        !usuarioActual.dni ||
        !usuarioActual.nombres ||
        !usuarioActual.apellidos;

      if (faltaDatosCertificado) {
        redirect("/completar-perfil");
      }

      if (
        usuarioActual.rol === "ASISTENTE_ADMINISTRATIVO" ||
        usuarioActual.rol === "CONTADURIA" ||
        usuarioActual.rol === "SECRETARIA"
      ) {
        redirect("/admin/configuracion");
      }

      if (usuarioActual.rol === "PROFESOR") {
        redirect("/docente");
      }

      if (usuarioActual.rol === "ESTUDIANTE") {
        redirect("/aula-virtual");
      }
    }
  }

  // 2. Carga de datos públicos compartidos
  const {
    configSitio,
    slidersActivos,
    programasParaMostrar,
    planesMembresiaBD,
    planesSimulacroBD,
  } = await cargarDatosPublicosSitio();

  const simulacroConDemo = planesSimulacroBD.find(
    (s) => s.habilitarDemoEnInicio
  );
  const urlWhatsappCambioCorreo = `https://wa.me/${configSitio.telefonoWhatsappCambioCorreo
    }?text=${encodeURIComponent(configSitio.mensajeBaseCambioCorreo)}`;

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950 pb-16 md:pb-0">
      {/* Barra de previsualización solo para Administrador */}
      {usuarioActual?.rol === "ADMINISTRADOR" && (
        <div className="bg-zinc-950 text-white px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 z-50">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>
              Vista Pública activa — Estás viendo la portada tal como la ven tus
              estudiantes.
            </span>
          </div>
          <Link
            href="/admin/configuracion"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1 text-zinc-950 font-extrabold hover:bg-amber-300"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Volver al Panel de Configuración</span>
          </Link>
        </div>
      )}

      {/* Cabecera transparente sobre el Video / Slider de fondo */}
      <HeaderPublico
        nombreEmpresa={configSitio.nombreEmpresa}
        subtituloEmpresa={configSitio.subtituloEmpresa}
        logoUrl={configSitio.logoUrl}
        sobreVideoHero={true}
      />

      <main className="flex-1">
        {/* Slider Hero Full-Width (Foto o Video MP4/WebM que cubre también detrás de la cabecera) */}
        <HeroSliderPortada
          sliders={slidersActivos}
          nombreEmpresa={configSitio.nombreEmpresa}
          slogan={configSitio.slogan}
          cubrirHeader={true}
        />

        {/* Catálogo de Cursos */}
        {programasParaMostrar.length > 0 ? (
          <CatalogoInteractivoLanding programas={programasParaMostrar} />
        ) : (
          <section className="py-16 bg-white border-b border-zinc-200 text-center">
            <div className="mx-auto max-w-4xl px-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-900">
                <BookOpen className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-2xl font-extrabold">
                Catálogo de Cursos y Diplomados
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Publica tus secciones en el panel administrativo para mostrarlas
                aquí y en <code>/cursos</code>.
              </p>
            </div>
          </section>
        )}

        {/* Bloque Resumen Simulador OECE (Enlace a /simulador-oece y /simulador-demo) */}
        <section
          id="simulador-oece"
          className="scroll-mt-20 py-16 bg-zinc-950 text-white"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 sm:p-10">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-zinc-950">
                    <ClipboardCheck className="h-4 w-4" />
                    MÓDULO ESPECIAL • PREPARACIÓN OFICIAL
                  </span>
                  <h2 className="text-2xl font-extrabold sm:text-3xl">
                    SIMULADORES DE EXAMEN DE CERTIFICACIÓN OECE
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-300">
                    Practica con banco de preguntas actualizado, temporizador
                    oficial, modo práctica y diagnóstico automático de temas a
                    reforzar.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    href={
                      simulacroConDemo
                        ? `/simulador-demo?plan=${simulacroConDemo.codigo}`
                        : "/simulador-demo"
                    }
                    className="rounded-xl bg-amber-400 px-5 py-3 text-xs sm:text-sm font-extrabold text-zinc-950 shadow-lg hover:bg-amber-300"
                  >
                    {simulacroConDemo
                      ? `Probar Demo Gratis (${simulacroConDemo.cantidadPreguntasDemo} preg.)`
                      : "Probar Demo"}
                  </Link>
                  <Link
                    href="/simulador-oece"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/20"
                  >
                    <span>Ver Página del Simulador</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {planesSimulacroBD.length > 0 && (
                <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {planesSimulacroBD.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-lg"
                    >
                      <div>
                        {plan.imagenPortada && (
                          <div className="h-40 w-full overflow-hidden bg-zinc-900">
                            <img
                              src={plan.imagenPortada}
                              alt={plan.nombre}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="p-6">
                          <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-[11px] font-extrabold text-amber-400">
                            NIVEL {plan.nivel}
                          </span>
                          <h3 className="mt-3 text-lg font-extrabold text-white">
                            {plan.nombre}
                          </h3>
                          {plan.permiteVentaIndividual && (
                            <div className="mt-3 flex items-baseline gap-2">
                              <span className="text-3xl font-extrabold text-white">
                                S/{" "}
                                {(plan.precioOferta ?? plan.precio).toFixed(2)}
                              </span>
                              <span className="text-xs text-zinc-400">
                                / {plan.duracionDiasVigencia} días
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="p-6 pt-0">
                        <Link
                          href={`/checkout?simulacro=${plan.codigo}`}
                          className="block w-full rounded-xl bg-amber-400 py-3 text-center text-xs font-extrabold text-zinc-950 hover:bg-amber-300"
                        >
                          Adquirir {plan.nombre}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bloque Resumen Membresías (Enlace a /membresias) */}
        <section
          id="membresias"
          className="scroll-mt-20 py-16 bg-white border-b border-zinc-200"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                  Planes de Suscripción
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-zinc-950 sm:text-3xl">
                  Accede a nuestros cursos y simuladores con una membresía
                </h2>
              </div>
              <Link
                href="/membresias"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-950 px-4 py-2 text-xs font-extrabold hover:bg-zinc-100"
              >
                <span>Ver todos los planes</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {planesMembresiaBD.length > 0 && (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {planesMembresiaBD.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-3xl border-2 ${m.destacado
                        ? "border-zinc-950 bg-zinc-950 text-white shadow-xl"
                        : "border-zinc-200 bg-zinc-50 text-zinc-950"
                      }`}
                  >
                    <div>
                      {m.imagenPortada && (
                        <div className="h-44 w-full overflow-hidden bg-zinc-900">
                          <img
                            src={m.imagenPortada}
                            alt={m.nombre}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-7">
                        <h3 className="text-xl font-extrabold">{m.nombre}</h3>
                        <div className="mt-3 text-3xl font-extrabold">
                          S/ {m.precio.toFixed(2)}
                        </div>
                        <p
                          className={`mt-3 text-xs ${m.destacado ? "text-zinc-300" : "text-zinc-600"
                            }`}
                        >
                          {m.descripcion}
                        </p>
                      </div>
                    </div>
                    <div className="p-7 pt-0">
                      <Link
                        href={`/checkout?suscripcion=${m.codigo}`}
                        className={`block w-full rounded-xl py-3 text-center text-xs font-extrabold ${m.destacado
                            ? "bg-amber-400 text-zinc-950 hover:bg-amber-300"
                            : "bg-zinc-950 text-white hover:bg-zinc-800"
                          }`}
                      >
                        Adquirir {m.nombre}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Verificador QR / DNI */}
        <section
          id="diplomas-verificacion"
          className="scroll-mt-20 py-16 bg-zinc-100 border-b border-zinc-200"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5 space-y-4">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                  <ShieldCheck className="h-4 w-4" />
                  VERIFICACIÓN CON CÁMARA QR Y CONSULTA POR DNI
                </span>
                <h2 className="text-2xl font-extrabold text-zinc-950 sm:text-3xl">
                  Verifica o descarga tus Credenciales y Certificados
                </h2>
                <p className="text-sm leading-relaxed text-zinc-600">
                  Escanea el código QR único o digita tu DNI / código de
                  registro para comprobar la autenticidad de tu certificado al
                  instante.
                </p>
              </div>
              <div className="lg:col-span-7">
                <VerificadorCertificado />
              </div>
            </div>
          </div>
        </section>

        {/* Soporte y Cambio de Correo */}
        <section id="contacto-soporte" className="py-16 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-6">
                <div>
                  <span className="text-xs font-bold uppercase text-zinc-500">
                    Inscripciones
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold">
                    Información de Cursos y Membresías
                  </h3>
                </div>
                <a
                  href={`https://wa.me/${configSitio.telefonoWhatsappAsesoria}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Asesoría por WhatsApp</span>
                </a>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-zinc-50 p-6">
                <div>
                  <span className="text-xs font-bold uppercase text-zinc-500">
                    Alumnos Matriculados
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold">
                    Pagos, Vouchers y Certificados
                  </h3>
                </div>
                <a
                  href={`https://wa.me/${configSitio.telefonoWhatsappAlumnos}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Soporte Alumnos WhatsApp</span>
                </a>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border-2 border-zinc-950 bg-zinc-950 text-white p-6">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase text-amber-400">
                    <KeyRound className="h-3.5 w-3.5" />
                    Restauración de Correo
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold">
                    ¿Perdiste el acceso a tu correo Gmail anterior?
                  </h3>
                </div>
                <a
                  href={urlWhatsappCambioCorreo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-xs font-extrabold text-zinc-950 hover:bg-amber-300"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Pedir Cambio de Correo</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <BotonesFlotantesAyuda
        telefonoWhatsapp={configSitio.telefonoWhatsappAsesoria}
        nombreEmpresa={configSitio.nombreEmpresa}
      />
      <FooterPublico nombreEmpresa={configSitio.nombreEmpresa} />
    </div>
  );
}