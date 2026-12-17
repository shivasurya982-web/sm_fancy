const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { verifyToken, requireAdmin, optionalAuth } = require('../middleware/auth');
const { upload, uploadToCloudinary } = require('../middleware/upload');
const { safeDeleteOrphanedAssets } = require('../utils/mediaSafety');

function parseBool(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  return String(val).toLowerCase() === 'true';
}

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function emitProductsUpdated(req, payload) {
  try {
    const io = req.app.get('io');
    if (io) io.emit('products_updated', payload);
  } catch (_) {}
}

// GET /api/products - Shared public & admin product listing
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      category,
      search,
      sort = 'newest',
      page = 1,
      limit = 50,
      isFeatured,
      isNewArrival,
      isTrending,
      isFlashSale,
      minPrice,
      maxPrice,
      excludeId,
      includeUnavailable,
      availability,
    } = req.query;

    const query = { isDeleted: { $ne: true } };

    // Only admins can inspect unavailable/archived-hidden items when explicitly requested
    const canSeeUnavailable = req.userRole === 'admin' && includeUnavailable === 'true';
    if (!canSeeUnavailable) {
      query.isAvailable = { $ne: false };
    } else if (availability === 'available') {
      query.isAvailable = { $ne: false };
    } else if (availability === 'unavailable') {
      query.isAvailable = false;
    }

    if (availability === 'in-stock') {
      query.stock = { $gt: 0 };
    } else if (availability === 'out-of-stock') {
      query.stock = { $lte: 0 };
    }

    if (category && category !== 'All') {
      query.category = { $regex: new RegExp(`^${category.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
    }
    if (excludeId) query._id = { $ne: excludeId };

    if (search && String(search).trim()) {
      const safeRegex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { name: safeRegex },
        { description: safeRegex },
        { category: safeRegex },
        { brand: safeRegex },
        { label: safeRegex },
        { tags: safeRegex },
      ];
    }

    if (isFeatured === 'true') query.isFeatured = true;
    if (isNewArrival === 'true') query.isNewArrival = true;
    if (isTrending === 'true') query.isTrending = true;
    if (isFlashSale === 'true') query.isFlashSale = true;

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      updated: { updatedAt: -1 },
      'price-asc': { price: 1 },
      'price-desc': { price: -1 },
      rating: { averageRating: -1 },
    };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));

    const products = await Product.find(query)
      .sort(sortMap[sort] || { createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean();

    const total = await Product.countDocuments(query);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load products' });
  }
});

// GET /api/products/:id - Single active product
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product || product.isDeleted) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch product' });
  }
});

// POST /api/products - Admin: create shared product (JSON or multipart)
router.post('/', verifyToken, requireAdmin, upload.array('images', 10), async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const category = String(req.body.category || '').trim();
    const price = Number(req.body.price);

    if (!name || !description || !category) {
      return res.status(400).json({ message: 'Product name, description, and category are required.' });
    }
    if (Number.isNaN(price) || price < 0) {
      return res.status(400).json({ message: 'Valid non-negative price is required.' });
    }

    let imageUrls = parseJsonArray(req.body.images).filter((u) => typeof u === 'string' && u.trim());
    let imagePublicIds = parseJsonArray(req.body.imagePublicIds).filter((id) => typeof id === 'string' && id.trim());

    if (req.files && req.files.length > 0) {
      const uploadResults = await Promise.all(
        req.files.map((file) => uploadToCloudinary(file.buffer, 'fancyworld/products'))
      );
      for (const result of uploadResults) {
        imageUrls.push(result.secure_url);
        imagePublicIds.push(result.public_id);
      }
    }

    const primaryImage =
      (typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()) ||
      imageUrls[0] ||
      '';

    if (primaryImage && !imageUrls.includes(primaryImage)) {
      imageUrls = [primaryImage, ...imageUrls];
    }

    const productData = {
      name,
      description,
      category,
      price,
      discount: req.body.discount !== undefined && req.body.discount !== '' ? Number(req.body.discount) : 0,
      brand: typeof req.body.brand === 'string' ? req.body.brand.trim() : '',
      label: typeof req.body.label === 'string' ? req.body.label.trim() : '',
      tags: parseJsonArray(req.body.tags),
      images: imageUrls,
      imageUrl: primaryImage,
      imagePublicIds,
      imageAltTexts: parseJsonArray(req.body.imageAltTexts),
      stock: req.body.stock !== undefined && req.body.stock !== '' ? Math.max(0, Number(req.body.stock) || 0) : 0,
      isAvailable: parseBool(req.body.isAvailable, true),
      isFeatured: parseBool(req.body.isFeatured, false),
      isNewArrival: parseBool(req.body.isNewArrival, false),
      isTrending: parseBool(req.body.isTrending, false),
      isFlashSale: parseBool(req.body.isFlashSale, false),
      showPriceOnWebsite: parseBool(req.body.showPriceOnWebsite, true),
      metalType: req.body.metalType,
      purity: req.body.purity,
      weight: req.body.weight,
      stoneInfo: req.body.stoneInfo,
      variants: req.body.variants ? parseJsonArray(req.body.variants) : [],
    };

    if (req.body.discountedPrice !== undefined && req.body.discountedPrice !== '' && req.body.discountedPrice !== null) {
      const dp = Number(req.body.discountedPrice);
      if (!Number.isNaN(dp) && dp >= 0) {
        productData.discountedPrice = dp;
      }
    }

    const product = new Product(productData);
    await product.save();

    emitProductsUpdated(req, { action: 'created', productId: product._id });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to create product' });
  }
});

// PUT /api/products/:id - Admin: update shared product & safely manage images
router.put('/:id', verifyToken, requireAdmin, upload.array('images', 10), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product || product.isDeleted) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const previousPublicIds = [...(product.imagePublicIds || [])];

    // Support full replacement/reordering of images when sent via JSON or multipart field
    if (req.body.images !== undefined) {
      product.images = parseJsonArray(req.body.images).filter((u) => typeof u === 'string' && u.trim());
    }
    if (req.body.imagePublicIds !== undefined) {
      product.imagePublicIds = parseJsonArray(req.body.imagePublicIds).filter((id) => typeof id === 'string' && id.trim());
    }
    if (req.body.imageAltTexts !== undefined) {
      product.imageAltTexts = parseJsonArray(req.body.imageAltTexts);
    }

    if (req.files && req.files.length > 0) {
      const uploadResults = await Promise.all(
        req.files.map((file) => uploadToCloudinary(file.buffer, 'fancyworld/products'))
      );
      const uploadedUrls = uploadResults.map((r) => r.secure_url);
      const uploadedIds = uploadResults.map((r) => r.public_id);
      product.images = [...(product.images || []), ...uploadedUrls];
      product.imagePublicIds = [...(product.imagePublicIds || []), ...uploadedIds];
    }

    if (typeof req.body.name === 'string' && req.body.name.trim()) product.name = req.body.name.trim();
    if (typeof req.body.description === 'string') product.description = req.body.description.trim();
    if (typeof req.body.category === 'string' && req.body.category.trim()) product.category = req.body.category.trim();
    if (typeof req.body.brand === 'string') product.brand = req.body.brand.trim();
    if (typeof req.body.label === 'string') product.label = req.body.label.trim();
    if (req.body.tags !== undefined) product.tags = parseJsonArray(req.body.tags);

    if (req.body.price !== undefined && req.body.price !== '') {
      const p = Number(req.body.price);
      if (Number.isNaN(p) || p < 0) return res.status(400).json({ message: 'Invalid price' });
      product.price = p;
    }
    if (req.body.discount !== undefined && req.body.discount !== '') {
      product.discount = Math.min(100, Math.max(0, Number(req.body.discount) || 0));
    }
    if (req.body.discountedPrice !== undefined && req.body.discountedPrice !== '' && req.body.discountedPrice !== null) {
      const dp = Number(req.body.discountedPrice);
      if (!Number.isNaN(dp) && dp >= 0) {
        product.discountedPrice = dp;
      }
    }
    if (req.body.stock !== undefined && req.body.stock !== '') {
      product.stock = Math.max(0, Number(req.body.stock) || 0);
    }

    if (req.body.isAvailable !== undefined) product.isAvailable = parseBool(req.body.isAvailable, product.isAvailable);
    if (req.body.isFeatured !== undefined) product.isFeatured = parseBool(req.body.isFeatured, product.isFeatured);
    if (req.body.isNewArrival !== undefined) product.isNewArrival = parseBool(req.body.isNewArrival, product.isNewArrival);
    if (req.body.isTrending !== undefined) product.isTrending = parseBool(req.body.isTrending, product.isTrending);
    if (req.body.isFlashSale !== undefined) product.isFlashSale = parseBool(req.body.isFlashSale, product.isFlashSale);
    if (req.body.showPriceOnWebsite !== undefined) {
      product.showPriceOnWebsite = parseBool(req.body.showPriceOnWebsite, product.showPriceOnWebsite);
    }

    if (req.body.imageUrl !== undefined) {
      const explicitPrimary = String(req.body.imageUrl || '').trim();
      product.imageUrl = explicitPrimary || product.images[0] || '';
    } else if (!product.images.includes(product.imageUrl)) {
      product.imageUrl = product.images[0] || '';
    }

    if (req.body.metalType !== undefined) product.metalType = req.body.metalType;
    if (req.body.purity !== undefined) product.purity = req.body.purity;
    if (req.body.weight !== undefined) product.weight = req.body.weight;
    if (req.body.stoneInfo !== undefined) product.stoneInfo = req.body.stoneInfo;
    if (req.body.variants !== undefined) product.variants = parseJsonArray(req.body.variants);

    await product.save();

    // Safely remove orphaned Cloudinary publicIds that are no longer on this product AND unused elsewhere
    const currentSet = new Set(product.imagePublicIds || []);
    const removedIds = previousPublicIds.filter((id) => !currentSet.has(id));
    if (removedIds.length > 0) {
      safeDeleteOrphanedAssets(removedIds, product._id).catch(() => {});
    }

    emitProductsUpdated(req, { action: 'updated', productId: product._id });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update product' });
  }
});

// DELETE /api/products/:id - Admin: soft-delete to protect historical orders & images
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product || product.isDeleted) {
      return res.status(404).json({ message: 'Product not found' });
    }

    product.isDeleted = true;
    product.isAvailable = false;
    product.deletedAt = new Date();
    await product.save();

    emitProductsUpdated(req, { action: 'deleted', productId: product._id });
    res.json({ message: 'Product archived and removed from public listings', id: product._id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

module.exports = router;
