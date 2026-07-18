const db = require('../db/connection');

function create({ subscriptionId, featureId, orgId, status, activatedAt }) {
  db.prepare(
    'INSERT INTO subscriptions (subscriptionId, featureId, orgId, status, activatedAt) VALUES (?, ?, ?, ?, ?)'
  ).run(subscriptionId, featureId, orgId, status, activatedAt);
  return get(subscriptionId);
}

function get(subscriptionId) {
  return db.prepare('SELECT * FROM subscriptions WHERE subscriptionId = ?').get(subscriptionId);
}

function findActiveForOrgAndFeature(orgId, featureId) {
  return db
    .prepare(
      "SELECT * FROM subscriptions WHERE orgId = ? AND featureId = ? AND status = 'active' ORDER BY activatedAt DESC LIMIT 1"
    )
    .get(orgId, featureId);
}

module.exports = { create, get, findActiveForOrgAndFeature };
