import { notFound } from "next/navigation";
import { getDesigner } from "@/lib/actions/designer-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { listCoverKey } from "@/lib/utils/cover-keys";
import { DesignerDetail } from "@/components/features/designers/designer-detail";

export default async function DesignerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const designer = await getDesigner(id);
  if (!designer) notFound();

  const imageUrls = await getPresignedImageUrls(designer.charts.map(listCoverKey));

  return <DesignerDetail designer={designer} imageUrls={imageUrls} />;
}
