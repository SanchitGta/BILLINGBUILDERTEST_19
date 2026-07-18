const path = require('path');
const express = require('express');
const { stubbedAuth } = require('./middleware/auth');
const indexRouter = require('./routes/index');

function createApp() {
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(stubbedAuth);

  app.use('/', indexRouter);

  return app;
}

module.exports = { createApp };
