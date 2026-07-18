CREATE TABLE IF NOT EXISTS subscriptions (
  subscriptionId TEXT PRIMARY KEY,
  featureId TEXT NOT NULL REFERENCES features(featureId),
  orgId TEXT NOT NULL,
  status TEXT NOT NULL,
  activatedAt TEXT NOT NULL
);
