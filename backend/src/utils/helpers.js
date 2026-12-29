export const round2 = n => Math.round((Number(n) || 0) * 100) / 100;

export function computeCouponDiscount(coupon, subtotal) {
  if (!coupon) return 0;
  let d = coupon.discountType === 'percent'
    ? (subtotal * coupon.discountValue) / 100
    : coupon.discountValue;
  if (coupon.maxDiscount) d = Math.min(d, coupon.maxDiscount);
  return round2(Math.min(d, subtotal));
}

export const SHIPPING_FLAT = 79;
export const FREE_SHIPPING_ABOVE = 999;
export const shippingFor = subtotal => (subtotal >= FREE_SHIPPING_ABOVE || subtotal === 0 ? 0 : SHIPPING_FLAT);
