import Link from "next/link";


export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="text-sm text-subtle">The page you are looking for does not exist or has moved.</p>
      <Link href="/" className="mt-2 text-sm font-medium text-brand hover:underline">
        Back to home
      </Link>
    </div>
  );
}
