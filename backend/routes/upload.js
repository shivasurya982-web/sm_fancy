const express = require('express');
const { upload, uploadToCloudinary } = require('../middleware/upload');
const { verifyToken, requireAdmin } = require('../middleware/auth');
const { safeDeleteOrphanedAssets } = require('../utils/mediaSafety');

const router = express.Router();

// Single image upload (used by Flutter review photos & single asset slots)
router.post(
  '/',
  verifyToken,
  upload.single('image'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No image uploaded' });
      }

      const folder =
        typeof req.body.folder === 'string' && req.body.folder.trim()
          ? `fancyworld/${req.body.folder.trim().replace(/[^a-zA-Z0-9_-]/g, '')}`
          : 'fancyworld/products';

      const result = await uploadToCloudinary(req.file.buffer, folder);

      res.json({
        imageUrl: result.secure_url,
        publicId: result.public_id,
      });
    } catch (err) {
      console.error('UPLOAD ERROR:', err);
      res.status(500).json({ message: err.message || 'Image upload failed' });
    }
  }
);

// Multi-image upload (Admin only — product galleries & website media)
router.post(
  '/multiple',
  verifyToken,
  requireAdmin,
  upload.array('images', 10),
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: 'No images uploaded' });
      }

      const folder =
        typeof req.body.folder === 'string' && req.body.folder.trim()
          ? `fancyworld/${req.body.folder.trim().replace(/[^a-zA-Z0-9_-]/g, '')}`
          : 'fancyworld/products';

      const results = await Promise.all(
        req.files.map((file) => uploadToCloudinary(file.buffer, folder))
      );

      res.json({
        images: results.map((r) => ({
          imageUrl: r.secure_url,
          publicId: r.public_id,
          width: r.width,
          height: r.height,
        })),
      });
    } catch (err) {
      console.error('MULTI UPLOAD ERROR:', err);
      res.status(500).json({ message: err.message || 'Batch image upload failed' });
    }
  }
);

// Safe orphan asset deletion (Admin only — skips images referenced by orders or other products)
router.delete('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId.trim() : '';
    if (!publicId) {
      return res.status(400).json({ message: 'Missing publicId' });
    }
    await safeDeleteOrphanedAssets([publicId]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove asset' });
  }
});

module.exports = router;
