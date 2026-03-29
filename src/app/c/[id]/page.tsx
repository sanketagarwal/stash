import { notFound } from "next/navigation";
import { getCollectionWithBookmarks } from "@/db/queries";
import { validateId } from "@/lib/utils";
import { CollectionView } from "@/components/collection-view";

export const dynamic = "force-dynamic";

export default async function PublicCollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idResult = validateId(id);

  if (!idResult.valid) {
    notFound();
  }

  const collection = await getCollectionWithBookmarks(idResult.numId);

  if (!collection || !collection.isPublic) {
    notFound();
  }

  const serializedBookmarks = collection.bookmarks.map((b) => ({
    ...b,
    createdAt: b.createdAt?.toISOString() ?? new Date().toISOString(),
  }));

  return (
    <CollectionView
      collection={{
        name: collection.name,
        description: collection.description,
        createdAt: collection.createdAt?.toISOString() ?? new Date().toISOString(),
      }}
      bookmarks={serializedBookmarks}
    />
  );
}
