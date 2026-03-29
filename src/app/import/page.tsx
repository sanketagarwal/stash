import { ImportForm } from "@/components/import-form";

export const dynamic = "force-dynamic";

export default function ImportPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-16">
      <div className="mb-8 flex items-center gap-4">
        <a
          href="/"
          className="text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          &larr; Back
        </a>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
          Import Bookmarks
        </h1>
      </div>
      <ImportForm />
    </div>
  );
}
