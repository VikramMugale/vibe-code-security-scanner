"use strict";

const { Router } = require("express");
const { z } = require("zod");
const { validateBody } = require("../middleware/validateBody");
const { createScan } = require("../controllers/scan.controller");

const router = Router();

const scanSchema = z.object({
  mode: z.enum(["local", "github"]).default("local"),
  projectPath: z.string().optional(),
  githubUrl: z.string().optional(),
});

// POST /api/scan
router.post("/", validateBody(scanSchema), createScan);

module.exports = router;
