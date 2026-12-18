import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { redirect } = await searchParams;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f4f6f9] p-4">
      {/* fundo com as cores da marca */}
      <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-[#00a88c]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 size-96 rounded-full bg-[#f7941d]/15 blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="rounded-3xl border border-black/5 bg-white px-7 pb-8 pt-7 shadow-xl shadow-primary/10">
          <div className="mb-6 flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/renantur-logo.png" alt="Renantur Viagens" className="h-20 w-auto object-contain" />
            <h1 className="mt-4 text-xl font-bold text-primary">Painel administrativo</h1>
            <p className="mt-1 text-sm text-primary/55">Entre com seu e-mail e senha para continuar</p>
          </div>
          <LoginForm redirectTo={redirect ?? "/admin"} />
        </div>

        <Link
          href="/"
          className="mt-5 flex items-center justify-center gap-1.5 text-sm text-primary/55 transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Voltar para o site
        </Link>
      </div>
    </div>
  );
}
