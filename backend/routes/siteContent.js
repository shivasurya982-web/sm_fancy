const express = require('express');
const router = express.Router();
const SiteContent = require('../models/SiteContent');
const { DEFAULT_WEBSITE_CONTENT } = require('../models/SiteContent');
const { verifyToken, requireAdmin } = require('../middleware/auth');

function mergeSiteContent(partial) {
  if (!partial || typeof partial !== 'object') {
    return JSON.parse(JSON.stringify(DEFAULT_WEBSITE_CONTENT));
  }
  return {
    general: { ...DEFAULT_WEBSITE_CONTENT.general, ...(partial.general || {}) },
    homepage: {
      ...DEFAULT_WEBSITE_CONTENT.homepage,
      ...(partial.homepage || {}),
      sectionVisibility: {
        ...DEFAULT_WEBSITE_CONTENT.homepage.sectionVisibility,
        ...(partial.homepage?.sectionVisibility || {}),
      },
      sectionOrder: Array.isArray(partial.homepage?.sectionOrder)
        ? partial.homepage.sectionOrder
        : DEFAULT_WEBSITE_CONTENT.homepage.sectionOrder,
    },
    about: {
      ...DEFAULT_WEBSITE_CONTENT.about,
      ...(partial.about || {}),
      brandValues: Array.isArray(partial.about?.brandValues)
        ? partial.about.brandValues
        : DEFAULT_WEBSITE_CONTENT.about.brandValues,
      additionalImages: Array.isArray(partial.about?.additionalImages)
        ? partial.about.additionalImages
        : DEFAULT_WEBSITE_CONTENT.about.additionalImages,
    },
    appPromo: {
      ...DEFAULT_WEBSITE_CONTENT.appPromo,
      ...(partial.appPromo || {}),
      screenshots: Array.isArray(partial.appPromo?.screenshots)
        ? partial.appPromo.screenshots
        : DEFAULT_WEBSITE_CONTENT.appPromo.screenshots,
      installInstructions: Array.isArray(partial.appPromo?.installInstructions)
        ? partial.appPromo.installInstructions
        : DEFAULT_WEBSITE_CONTENT.appPromo.installInstructions,
      verifiedFeatures: Array.isArray(partial.appPromo?.verifiedFeatures)
        ? partial.appPromo.verifiedFeatures
        : DEFAULT_WEBSITE_CONTENT.appPromo.verifiedFeatures,
    },
    contact: {
      ...DEFAULT_WEBSITE_CONTENT.contact,
      ...(partial.contact || {}),
      otherSocialLinks: Array.isArray(partial.contact?.otherSocialLinks)
        ? partial.contact.otherSocialLinks
        : DEFAULT_WEBSITE_CONTENT.contact.otherSocialLinks,
    },
    appearance: {
      ...DEFAULT_WEBSITE_CONTENT.appearance,
      ...(partial.appearance || {}),
      pageVisibility: {
        ...DEFAULT_WEBSITE_CONTENT.appearance.pageVisibility,
        ...(partial.appearance?.pageVisibility || {}),
      },
    },
  };
}

async function getOrInitSiteContent() {
  let doc = await SiteContent.findOne({ key: 'default' });
  if (!doc) {
    doc = await SiteContent.create({
      key: 'default',
      draft: DEFAULT_WEBSITE_CONTENT,
      published: DEFAULT_WEBSITE_CONTENT,
      revision: 1,
    });
  }
  return doc;
}

// Public: Fetch published website-only editorial content
router.get('/', async (req, res) => {
  try {
    const doc = await getOrInitSiteContent();
    res.json({
      content: mergeSiteContent(doc.published),
      revision: doc.revision,
      updatedAt: doc.updatedAt,
      publishedAt: doc.publishedAt,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load site content' });
  }
});

// Admin: Fetch draft + published state
router.get('/admin', verifyToken, requireAdmin, async (req, res) => {
  try {
    const doc = await getOrInitSiteContent();
    res.json({
      draft: mergeSiteContent(doc.draft),
      published: mergeSiteContent(doc.published),
      revision: doc.revision,
      updatedAt: doc.updatedAt,
      publishedAt: doc.publishedAt,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load admin site content' });
  }
});

// Admin: Save draft website content
router.put('/admin', verifyToken, requireAdmin, async (req, res) => {
  try {
    const incoming = req.body?.draft;
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ message: 'Missing draft payload' });
    }
    const merged = mergeSiteContent(incoming);
    if (!String(merged.general.businessName || '').trim() || !String(merged.homepage.headline || '').trim()) {
      return res.status(400).json({ message: 'Business name and headline are required.' });
    }

    const doc = await getOrInitSiteContent();
    doc.draft = merged;
    doc.revision = (doc.revision || 1) + 1;
    doc.markModified('draft');
    await doc.save();

    res.json({
      draft: mergeSiteContent(doc.draft),
      published: mergeSiteContent(doc.published),
      revision: doc.revision,
      updatedAt: doc.updatedAt,
      publishedAt: doc.publishedAt,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to save draft website content' });
  }
});

// Admin: Publish draft to live public website
router.post('/publish', verifyToken, requireAdmin, async (req, res) => {
  try {
    const doc = await getOrInitSiteContent();
    if (req.body?.draft && typeof req.body.draft === 'object') {
      doc.draft = mergeSiteContent(req.body.draft);
      doc.markModified('draft');
    }
    doc.published = mergeSiteContent(doc.draft);
    doc.markModified('published');
    doc.revision = (doc.revision || 1) + 1;
    doc.publishedAt = new Date();
    await doc.save();

    res.json({
      draft: mergeSiteContent(doc.draft),
      published: mergeSiteContent(doc.published),
      revision: doc.revision,
      updatedAt: doc.updatedAt,
      publishedAt: doc.publishedAt,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to publish website content' });
  }
});

// Admin: Discard unpublished draft changes
router.post('/discard', verifyToken, requireAdmin, async (req, res) => {
  try {
    const doc = await getOrInitSiteContent();
    doc.draft = mergeSiteContent(doc.published);
    doc.markModified('draft');
    doc.revision = (doc.revision || 1) + 1;
    await doc.save();

    res.json({
      draft: mergeSiteContent(doc.draft),
      published: mergeSiteContent(doc.published),
      revision: doc.revision,
      updatedAt: doc.updatedAt,
      publishedAt: doc.publishedAt,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to discard draft' });
  }
});

module.exports = router;
