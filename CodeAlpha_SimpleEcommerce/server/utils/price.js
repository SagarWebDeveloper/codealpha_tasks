export const getEffectivePrice = (product) => {
  if (!product) return 0;
  const price = Number(product.price) || 0;
  const discountPrice = Number(product.discountPrice) || 0;
  return discountPrice > 0 && discountPrice < price ? discountPrice : price;
};
