const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const Product = require('../models/Product');
const { verifyToken, requireAdmin } = require('../middleware/auth');

function emitCategoriesUpdated(req) {
  try {
    const io = req.app.get('io');
    if (io) io.emit('products_updated', { action: 'categories_updated' });
  } catch (_) {}
}

router.get('/', async (req, res) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }).lean(),
      Product.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: { $toLower: '$category' }, count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));
    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat.name || '').toLowerCase()) || 0,
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load categories' });
  }
});

router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ message: 'Category name is required' });
    }
    const category = await Category.create({
      name,
      image: req.body.image || '',
    });
    emitCategoriesUpdated(req);
    res.status(201).json({ ...category.toObject(), productCount: 0 });
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to create category' });
  }
});

router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const existing = await Category.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Category not found' });

    const nextName = String(req.body.name || existing.name).trim();
    const prevName = existing.name;

    existing.name = nextName;
    if (req.body.image !== undefined) existing.image = req.body.image;
    await existing.save();

    // Keep product category references synchronized if category was renamed
    if (prevName && nextName && prevName !== nextName) {
      await Product.updateMany(
        { category: prevName, isDeleted: { $ne: true } },
        { $set: { category: nextName } }
      );
    }

    emitCategoriesUpdated(req);
    res.json(existing);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Failed to update category' });
  }
});

router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found' });

    const activeCount = await Product.countDocuments({
      isDeleted: { $ne: true },
      category: { $regex: new RegExp(`^${category.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });

    if (activeCount > 0) {
      return res.status(400).json({
        message: `Cannot delete "${category.name}" while ${activeCount} active product(s) use it.`,
      });
    }

    await category.deleteOne();
    emitCategoriesUpdated(req);
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete category' });
  }
});

module.exports = router;
