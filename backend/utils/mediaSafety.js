const Product = require('../models/Product');
const Order = require('../models/Order');
const { deleteFromCloudinary } = require('../middleware/upload');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely deletes Cloudinary assets only if no active Product or historical Order references them.
 */
async function safeDeleteOrphanedAssets(publicIds = [], excludeProductId = null) {
  if (!Array.isArray(publicIds) || publicIds.length === 0) return;

  for (const rawId of publicIds) {
    const publicId = typeof rawId === 'string' ? rawId.trim() : '';
    if (!publicId) continue;

    const pattern = new RegExp(escapeRegex(publicId));

    const usedInOrder = await Order.exists({
      'items.image': { $regex: pattern },
    });
    if (usedInOrder) continue;

    const productQuery = {
      isDeleted: { $ne: true },
      $or: [
        { imagePublicIds: publicId },
        { images: { $regex: pattern } },
        { imageUrl: { $regex: pattern } },
      ],
    };
    if (excludeProductId) {
      productQuery._id = { $ne: excludeProductId };
    }

    const usedInOtherProduct = await Product.exists(productQuery);
    if (usedInOtherProduct) continue;

    await deleteFromCloudinary(publicId);
  }
}

module.exports = { safeDeleteOrphanedAssets };
