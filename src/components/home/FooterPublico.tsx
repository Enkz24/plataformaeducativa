// src/components/home/FooterPublico.tsx
import Link from "next/link";

export default function FooterPublico({
    nombreEmpresa,
}: {
    nombreEmpresa: string;
}) {
    return (
        <footer className="bg-zinc-950 text-zinc-400 border-t border-zinc-800">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
                <div>
                    © {new Date().getFullYear()} {nombreEmpresa} — Todos los derechos
                    reservados.
                </div>
                <div className="flex flex-wrap items-center gap-5 font-semibold">
                    <Link href="/cursos" className="hover:text-white">
                        Cursos y Diplomados
                    </Link>
                    <Link href="/simulador-oece" className="hover:text-white">
                        Simulador OECE
                    </Link>
                    <Link href="/membresias" className="hover:text-white">
                        Membresías
                    </Link>
                    <Link href="/aula-virtual" className="hover:text-white">
                        Aula Virtual
                    </Link>
                    <Link href="/libro-reclamaciones" className="hover:text-white">
                        Libro de Reclamaciones
                    </Link>
                </div>
            </div>
        </footer>
    );
}