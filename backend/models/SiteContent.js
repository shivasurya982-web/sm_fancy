const mongoose = require('mongoose');

const DEFAULT_WEBSITE_CONTENT = {
  general: {
    businessName: 'SM Fancy',
    fullName: 'Siva Murugan Fancy',
    logoUrl: '',
    logoPublicId: '',
    tagline: 'Timeless Ornamentation. Genuine Craft.',
    shortAbout:
      'SM Fancy (Siva Murugan Fancy) in Tiruchendur curates bangles, earrings, necklaces, chains, rings, and jewellery sets paired with our official Android shopping app.',
    businessDescription:
      'Siva Murugan Fancy in Tiruchendur offers curated jewellery and fashion collections backed by our official Android mobile application.',
  },
  homepage: {
    headline: 'Fine Jewellery & Fashion Ornaments, Curated in Tiruchendur.',
    subtitle:
      'Explore genuine products from Siva Murugan Fancy and download our Android application for effortless browsing, wishlisting, and order tracking.',
    heroBackgroundUrl: '',
    heroBackgroundPublicId: '',
    heroProductUrl: '',
    heroProductPublicId: '',
    primaryCtaText: 'Explore Collections',
    secondaryCtaText: 'Download Android App',
    aboutSectionContent:
      'Siva Murugan Fancy brings curated traditional and contemporary ornaments together under one trusted store in Tiruchendur—connected live with our Android app.',
    featuredCollectionTitle: 'Curated Collections',
    sectionVisibility: {
      hero: true,
      about: true,
      collections: true,
      gallery: true,
      appPromo: true,
      contact: true,
    },
    sectionOrder: ['hero', 'about', 'collections', 'gallery', 'appPromo', 'contact'],
  },
  about: {
    heading: 'About Siva Murugan Fancy',
    fullDescription:
      'SM Fancy (Siva Murugan Fancy) serves customers from Tiruchendur with curated bangles, earrings, necklaces, chains, rings, and coordinated jewellery sets.',
    shopStory:
      'Every product showcased on our website comes directly from our shared store inventory—so what you browse here matches what is available in our Android app.',
    brandValues: [
      {
        id: 'val-authenticity',
        title: 'Genuine Store Catalog',
        description:
          'Every product, price, and photograph is managed centrally so the website and Android app always match.',
      },
      {
        id: 'val-curation',
        title: 'Focused Curation',
        description:
          'Curated selections across bangles, earrings, necklaces, chains, rings, and jewellery sets.',
      },
      {
        id: 'val-mobile',
        title: 'Connected Android Experience',
        description:
          'Shop directly through the SM Fancy Android app with Razorpay, UPI, Cash on Delivery, and live order tracking.',
      },
    ],
    additionalImages: [],
  },
  appPromo: {
    description:
      'Download the official SM Fancy Android application to browse live inventory, zoom into product photos, save your wishlist, and track every order.',
    apkDownloadUrl: 'https://github.com/shivasurya982-web/sm_fancy/releases/download/v1.0.0/app-release.apk',
    appVersion: '1.0.0',
    minAndroid: 'Android 5.0 (API 21)+',
    downloadButtonText: 'Download Android App',
    screenshots: [],
    installInstructions: [
      {
        step: '01',
        title: 'Download the APK',
        detail: 'Tap the Download button to save the official SM Fancy Android APK directly to your phone.',
      },
      {
        step: '02',
        title: 'Allow Browser Install',
        detail: 'Enable installation from unknown sources for your browser or file manager when prompted.',
      },
      {
        step: '03',
        title: 'Install & Shop',
        detail: 'Open the downloaded APK to install SM Fancy and sign in or create an account.',
      },
    ],
    verifiedFeatures: [
      {
        id: 'feat-auth',
        title: 'Account Registration & Login',
        badge: 'Verified App Feature',
        description: 'Create an account with email, sign in securely, and recover passwords with recovery hints.',
      },
      {
        id: 'feat-browse',
        title: 'Catalog Search & Filters',
        badge: 'Verified App Feature',
        description: 'Browse categories, search products, and filter by price, stock availability, and rating.',
      },
      {
        id: 'feat-viewer',
        title: 'Pinch-to-Zoom Image Viewer',
        badge: 'Verified App Feature',
        description: 'Inspect product photos in full-screen view alongside verified buyer ratings and photo reviews.',
      },
      {
        id: 'feat-wishlist',
        title: 'Wishlist & Shopping Bag',
        badge: 'Verified App Feature',
        description: 'Save items to your wishlist, manage quantities in your bag, and apply available coupon codes.',
      },
      {
        id: 'feat-checkout',
        title: 'Saved Addresses & Checkout',
        badge: 'Verified App Feature',
        description: 'Save delivery addresses with Tiruchendur and standard shipping rates and pay via Razorpay, UPI, or COD.',
      },
      {
        id: 'feat-tracking',
        title: '5-Stage Order Tracking',
        badge: 'Verified App Feature',
        description: 'Track orders across Placed, Packed, Shipped, Out for Delivery, and Delivered stages, plus in-app chat.',
      },
    ],
  },
  contact: {
    phone: '',
    whatsappNumber: '',
    email: '',
    fullAddress: 'Siva Murugan Fancy, Tiruchendur, Tamil Nadu, India',
    businessHours: '',
    googleMapsUrl: '',
    instagramUrl: '',
    facebookUrl: '',
    otherSocialLinks: [],
  },
  appearance: {
    accentColor: '#C9A96E',
    galleryBackgroundUrl: '',
    galleryBackgroundPublicId: '',
    footerText:
      'Siva Murugan Fancy (SM Fancy) — Tiruchendur. Promotional showcase & official Android app portal.',
    pageVisibility: {
      about: true,
      collections: true,
      gallery: true,
      app: true,
      contact: true,
    },
  },
};

const siteContentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    draft: { type: mongoose.Schema.Types.Mixed, default: () => DEFAULT_WEBSITE_CONTENT },
    published: { type: mongoose.Schema.Types.Mixed, default: () => DEFAULT_WEBSITE_CONTENT },
    revision: { type: Number, default: 1 },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SiteContent', siteContentSchema);
module.exports.DEFAULT_WEBSITE_CONTENT = DEFAULT_WEBSITE_CONTENT;
