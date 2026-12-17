const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number },
  stock: { type: Number, default: 0 },
  sku: { type: String },
});

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 },
    discountedPrice: { type: Number, min: 0 },

    category: {
      type: String,
      required: true,
      trim: true,
    },
    brand: { type: String, default: '' },
    tags: [{ type: String }],
    label: { type: String, default: '', trim: true },

    // Images
    imageUrl: { type: String, default: '' },
    images: [{ type: String }],
    imageAltTexts: [{ type: String }],
    video: { type: String },

    // Stock & Availability
    stock: { type: Number, default: 100, min: 0 },
    isAvailable: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    showPriceOnWebsite: { type: Boolean, default: true },
    variants: [variantSchema],

    // Jewelry Specific Details
    metalType: { type: String },
    purity: { type: String },
    weight: { type: String },
    stoneInfo: { type: String },
    makingCharge: { type: Number },
    hallmark: { type: String },
    certification: { type: String },
    careInstructions: { type: String },
    authenticityInfo: { type: String },

    // Ratings & Reviews
    averageRating: { type: Number, default: 5.0 },
    numReviews: { type: Number, default: 0 },

    // Flags
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isFlashSale: { type: Boolean, default: false },
    flashSaleEndsAt: { type: Date },

    // Cloudinary public IDs for safe orphan cleanup
    imagePublicIds: [{ type: String }],
  },
  { timestamps: true }
);

// Auto-reconcile discount % and discountedPrice consistently on both create & update
productSchema.pre('save', function (next) {
  const basePrice = Number(this.price) || 0;
  const hasExplicitDiscountPrice =
    this.discountedPrice != null &&
    basePrice > 0 &&
    this.discountedPrice >= 0 &&
    this.discountedPrice < basePrice;

  if (
    hasExplicitDiscountPrice &&
    (!this.discount || this.discount === 0 || (this.isModified('discountedPrice') && !this.isModified('discount')))
  ) {
    this.discount = Math.round(((basePrice - this.discountedPrice) / basePrice) * 100);
  } else if (this.discount > 0 && basePrice > 0) {
    this.discountedPrice = Math.round(basePrice * (1 - this.discount / 100));
  } else {
    this.discountedPrice = basePrice;
    if (this.discount < 0) this.discount = 0;
  }

  // Keep primary imageUrl aligned with images[0] if unset
  if ((!this.imageUrl || !this.imageUrl.trim()) && Array.isArray(this.images) && this.images.length > 0) {
    this.imageUrl = this.images[0];
  }

  next();
});

// Indexes for shared public queries & search
productSchema.index({ name: 'text', description: 'text', tags: 'text', brand: 'text', category: 'text' });
productSchema.index({ isDeleted: 1, isAvailable: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model('Product', productSchema);
