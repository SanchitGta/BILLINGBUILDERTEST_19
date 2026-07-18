const crypto = require('crypto');
const express = require('express');
const featureModel = require('../models/feature');
const subscriptionModel = require('../models/subscription');

const router = express.Router();

const FEATURE_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function validateFeatureInput({ featureId, displayName, price }) {
  if (!featureId || !FEATURE_ID_PATTERN.test(featureId)) {
    return 'Feature ID must be a lowercase slug (letters, numbers, hyphens), e.g. "advanced-reports".';
  }
  if (!displayName || !String(displayName).trim()) {
    return 'Display Name is required.';
  }
  if (price === undefined || price === null || price === '') {
    return 'Price is required.';
  }
  const numericPrice = Number(price);
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    return 'Price must be a non-negative number.';
  }
  return null;
}

function wantsHtml(req) {
  return req.accepts(['html', 'json']) === 'html';
}

router.get('/', (req, res) => {
  res.render('index', { auth: req.auth });
});

router.get('/admin/features/new', (req, res) => {
  res.render('admin/features-new', { auth: req.auth, error: null, values: {}, created: null });
});

router.post('/features', (req, res) => {
  const { featureId, displayName, price } = req.body || {};

  const validationError = validateFeatureInput({ featureId, displayName, price });
  if (validationError) {
    if (wantsHtml(req)) {
      return res
        .status(400)
        .render('admin/features-new', { auth: req.auth, error: validationError, values: { featureId, displayName, price }, created: null });
    }
    return res.status(400).json({ error: validationError });
  }

  if (featureModel.get(featureId)) {
    const message = `Feature ID "${featureId}" is already in use.`;
    if (wantsHtml(req)) {
      return res
        .status(409)
        .render('admin/features-new', { auth: req.auth, error: message, values: { featureId, displayName, price }, created: null });
    }
    return res.status(409).json({ error: message });
  }

  const feature = featureModel.create({ featureId, displayName, price: Number(price) });

  if (wantsHtml(req)) {
    return res
      .status(201)
      .render('admin/features-new', { auth: req.auth, error: null, values: {}, created: feature });
  }
  return res.status(201).json(feature);
});

router.get('/features/:featureId', (req, res) => {
  const feature = featureModel.get(req.params.featureId);
  if (!feature) {
    return res.status(404).json({ error: 'Feature not found.' });
  }
  return res.json(feature);
});

function buildBillingState(feature, activeSubscription) {
  if (activeSubscription) {
    return {
      featureId: feature.featureId,
      displayName: feature.displayName,
      price: feature.price,
      status: 'active',
      activatedAt: activeSubscription.activatedAt,
    };
  }
  return {
    featureId: feature.featureId,
    displayName: feature.displayName,
    price: feature.price,
    status: 'inactive',
    activatedAt: null,
  };
}

router.get('/billing/:featureId/state', (req, res) => {
  const feature = featureModel.get(req.params.featureId);
  if (!feature) {
    return res.status(404).json({ error: 'Feature not found.' });
  }

  const activeSubscription = subscriptionModel.findActiveForOrgAndFeature(req.auth.org.orgId, feature.featureId);
  const state = buildBillingState(feature, activeSubscription);

  if (wantsHtml(req)) {
    return res.render('billing/state', { auth: req.auth, state });
  }
  return res.json(state);
});

router.post('/billing/:featureId/activate', (req, res) => {
  const feature = featureModel.get(req.params.featureId);
  if (!feature) {
    return res.status(404).json({ error: 'Feature not found.' });
  }

  const orgId = req.auth.org.orgId;
  let activeSubscription = subscriptionModel.findActiveForOrgAndFeature(orgId, feature.featureId);

  if (!activeSubscription) {
    activeSubscription = subscriptionModel.create({
      subscriptionId: `sub_${crypto.randomUUID()}`,
      featureId: feature.featureId,
      orgId,
      status: 'active',
      activatedAt: new Date().toISOString(),
    });
  }

  if (wantsHtml(req)) {
    return res.redirect(303, `/billing/${feature.featureId}/state`);
  }
  return res.status(201).json(buildBillingState(feature, activeSubscription));
});

module.exports = router;
