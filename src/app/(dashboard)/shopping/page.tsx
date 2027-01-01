import { getShoppingList } from "@/lib/actions/shopping-cart-actions";
import { getPresignedImageUrls } from "@/lib/actions/storage/upload-actions";
import { ShoppingCart } from "@/components/features/shopping/shopping-cart";

export default async function ShoppingPage() {
  const data = await getShoppingList();

  const coverKeys = [
    ...data.unshared.projects.map((project) => project.coverThumbnailUrl),
    ...data.shared.flatMap(({ projects }) => projects.map(({ coverKey }) => coverKey)),
  ];
  const imageUrls = await getPresignedImageUrls(coverKeys.filter((key) => key !== null));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Shopping Cart</h1>
        <p className="text-muted-foreground text-sm">Select projects to build your shopping list</p>
      </div>

      <ShoppingCart data={data} imageUrls={imageUrls} />
    </div>
  );
}
