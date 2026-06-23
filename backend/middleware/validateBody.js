"use strict";

/**
 * Factory that returns a middleware which validates req.body against a Zod schema.
 * On failure it returns 400 with the first validation message.
 * On success it replaces req.body with the parsed (coerced) data and calls next().
 *
 * @param {import('zod').ZodSchema} schema
 */
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const message =
        result.error.issues[0]?.message || "Invalid request body.";
      return res.status(400).json({ message });
    }

    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
