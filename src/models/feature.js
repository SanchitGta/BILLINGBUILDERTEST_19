const db = require('../db/connection');

function create({ featureId, displayName, price }) {
  db.prepare('INSERT INTO features (featureId, displayName, price) VALUES (?, ?, ?)').run(
    featureId,
    displayName,
    price
  );
  return get(featureId);
}

function get(featureId) {
  return db.prepare('SELECT * FROM features WHERE featureId = ?').get(featureId);
}

module.exports = { create, get };
