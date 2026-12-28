export type ReviewOrder = {
  user_id: string;
  status: string;
  items: unknown;
};

export function hasCompletedPurchaseForProduct(
  orders: ReviewOrder[],
  userId: string,
  productId: string,
): boolean {
  return orders.some((order) => {
    if (order.user_id !== userId || order.status !== 'selesai' || !Array.isArray(order.items)) return false;
    return order.items.some((item) =>
      !!item && typeof item === 'object' && 'id' in item && String(item.id) === productId
    );
  });
}
