const { createApp } = require('./app');
const { runMigrations } = require('./db/migrate');

const PORT = process.env.PORT || 3000;

runMigrations();

const app = createApp();

app.listen(PORT, () => {
  console.log(`BillingBuilder listening on port ${PORT}`);
});
