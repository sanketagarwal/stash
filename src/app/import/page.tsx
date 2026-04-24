import { ImportForm } from "@/components/import-form";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const session = await auth();
  if (!session?.user) redirect("/api/auth/signin");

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
