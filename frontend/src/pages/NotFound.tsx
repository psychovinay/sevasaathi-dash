import { Link } from "react-router-dom";
import { LogoMark } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center" data-testid="not-found-page">
      <LogoMark className="h-12 w-14" />
      <h1 className="mt-6 text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-600">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white hover:bg-blue-700" data-testid="not-found-home-link">Back to home</Link>
    </div>
  );
}
