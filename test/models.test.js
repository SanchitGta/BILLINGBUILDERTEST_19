const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DB_PATH = ':memory:';

const { runMigrations } = require('../src/db/migrate');
const featureModel = require('../src/models/feature');
const subscriptionModel = require('../src/models/subscription');

runMigrations();

test('feature model creates and reads a feature', () => {
  const feature = featureModel.create({
    featureId: 'advanced-reports',
    displayName: 'Advanced Reports',
    price: 19.99,
  });

  assert.equal(feature.featureId, 'advanced-reports');
  assert.equal(feature.displayName, 'Advanced Reports');
  assert.equal(feature.price, 19.99);

  const fetched = featureModel.get('advanced-reports');
  assert.deepEqual(fetched, feature);
});

test('feature model returns undefined for an unknown featureId', () => {
  assert.equal(featureModel.get('does-not-exist'), undefined);
});

test('subscription model creates and reads a subscription', () => {
  featureModel.create({
    featureId: 'priority-support',
    displayName: 'Priority Support',
    price: 9.99,
  });

  const subscription = subscriptionModel.create({
    subscriptionId: 'sub_1',
    featureId: 'priority-support',
    orgId: 'org_demo',
    status: 'active',
    activatedAt: '2026-07-18T00:00:00.000Z',
  });

  assert.equal(subscription.status, 'active');

  const fetched = subscriptionModel.get('sub_1');
  assert.deepEqual(fetched, subscription);
});

test('subscription model finds the active subscription for an org and feature', () => {
  featureModel.create({
    featureId: 'audit-log',
    displayName: 'Audit Log',
    price: 4.99,
  });

  assert.equal(subscriptionModel.findActiveForOrgAndFeature('org_demo', 'audit-log'), undefined);

  subscriptionModel.create({
    subscriptionId: 'sub_2',
    featureId: 'audit-log',
    orgId: 'org_demo',
    status: 'active',
    activatedAt: '2026-07-18T00:00:00.000Z',
  });

  const active = subscriptionModel.findActiveForOrgAndFeature('org_demo', 'audit-log');
  assert.equal(active.subscriptionId, 'sub_2');
});
