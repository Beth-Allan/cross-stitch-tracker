import { notFound } from "next/navigation";
import { SharedProjectsPage } from "@/components/features/shared-projects/shared-projects-page";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { requireAuth } from "@/lib/auth-guard";
import { getSharedProjects } from "@/lib/queries/shared-projects";

export default async function SharedProjectsRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAuth();
  const shared = await getSharedProjects(user.id, id);
  if (!shared) notFound();

  const imageUrls = await getPresignedImageUrls(shared.projects.map(({ coverKey }) => coverKey));

  return <SharedProjectsPage shared={shared} imageUrls={imageUrls} />;
}
