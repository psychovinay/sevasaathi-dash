import Logo from "@/components/brand/Logo";
import { PUBLIC_NAV } from "@/config/navigation";

export default function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white" data-testid="public-footer">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <Logo size="sm" />
          <p className="mt-2 max-w-sm text-sm text-slate-500">Inclusive local services — for every household and every worker, with or without a smartphone.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
          {PUBLIC_NAV.map((l) => (
            <a key={l.href} href={l.href} className="text-sm text-slate-600 hover:text-blue-600" data-testid={`footer-link-${l.href.slice(1)}`}>{l.label}</a>
          ))}
        </nav>
        <p className="text-sm text-slate-400">© {new Date().getFullYear()} SevaSaathi</p>
      </div>
    </footer>
  );
}
