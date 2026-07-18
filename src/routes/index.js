const express = require('express');
const featureModel = require('../models/feature');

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

module.exports = router;
