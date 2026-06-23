"use strict";

const { nodeEnv } = require("../config/env");

/**
 * Global error-handling middleware (must have 4 params so Express recognises it).
 * Catches errors thrown or passed via next(err) from any route or middleware.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const message =
    status < 500
      ? err.message
      : "An unexpected error occurred. Please try again.";

  // Log the full error server-side in all environments
  if (status >= 500) {
    console.error("[error]", err);
  }

  // Include stack trace in development for easier debugging
  const body = { message };
  if (nodeEnv === "development" && status >= 500 && err.stack) {
    body.stack = err.stack;
  }

  res.status(status).json(body);
}

module.exports = { errorHandler };
