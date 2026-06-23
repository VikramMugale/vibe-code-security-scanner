"use strict";

const { Router } = require("express");
const { z } = require("zod");
const { validateBody } = require("../middleware/validateBody");
const { explainFinding, aiStatus } = require("../controllers/explain.controller");

const router = Router();

const explainSchema = z.object({
  title:    z.string().min(1),
  severity: z.string().optional(),
  category: z.string().optional(),
  file:     z.string().optional(),
  line:     z.number().optional(),
  evidence: z.string().min(1),
  why:      z.string().optional(),
  fix:      z.string().optional()
});

// GET  /api/explain/status
router.get("/status", aiStatus);

// POST /api/explain
router.post("/", validateBody(explainSchema), explainFinding);

module.exports = router;
