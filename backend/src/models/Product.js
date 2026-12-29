import mongoose from 'mongoose';

const sizeStockSchema = new mongoose.Schema({
  size: { type: String, required: true, trim: true },
  stock: { type: Number, required: true, default: 0, min: 0 },
}, { _id: false });

const colorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  hex: { type: String, default: '#111111' },
}, { _id: false });

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 140 },
  slug: { type: String, trim: true, lowercase: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, min: 0 },
  category: {
    type: String, required: true,
    enum: ['T-Shirts', 'Shirts', 'Jeans', 'Trousers', 'Jackets', 'Accessories'],
  },
  brand: { type: String, default: 'AURELO' },
  images: [{ type: String }],
  colors: [colorSchema],
  sizes: [sizeStockSchema],
  sku: { type: String, trim: true },
  featured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  rating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  sold: { type: Number, default: 0 },
}, { timestamps: true });

productSchema.pre('save', function () {
  if (!this.slug && this.name) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
});
productSchema.virtual('totalStock').get(function () {
  return (this.sizes || []).reduce((s, x) => s + (x.stock || 0), 0);
});
productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export default mongoose.model('Product', productSchema);
