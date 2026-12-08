import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { fileUrl } from "@/lib/storage";
import { Logo } from "./logo";
import { Avatar } from "./avatar";
import { logout } from "@/app/actions/auth";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href={user ? "/panel" : "/"}>
          <Logo />
        </Link>
        {user ? (
          <nav className="flex items-center gap-1 text-sm">
            <Link href="/panel" className="whitespace-nowrap rounded-lg px-3 py-2 font-medium hover:bg-slate-100">Mis grupos</Link>
            {user.role === "ADMIN" && (
              <Link href="/admin" className="rounded-lg px-3 py-2 font-medium hover:bg-slate-100">Admin</Link>
            )}
            <Link href="/perfil" className="ml-1" title="Mi perfil">
              <Avatar src={fileUrl(user.photoKey)} name={user.name} size={36} />
            </Link>
            <form action={logout}>
              <button className="rounded-lg px-2 py-2 text-xs text-slate-500 hover:bg-slate-100">Salir</button>
            </form>
          </nav>
        ) : (
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/ingresar" className="btn-secondary">Ingresar</Link>
            <Link href="/registro" className="btn-primary whitespace-nowrap">Crear cuenta</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
