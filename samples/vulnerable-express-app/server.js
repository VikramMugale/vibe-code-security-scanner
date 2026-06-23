const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const multer = require("multer");
const mysql = require("mysql2/promise");
const { MongoClient } = require("mongodb");

const app = express();
const upload = multer({});
const apiKey = "sk-demo1234567890supersecretkey";

app.use(cors());
app.use(express.json());

app.post("/login", async (req, res) => {
  const token = jwt.sign({ email: req.body.email }, process.env.JWT_SECRET || "secret");
  res.json({ token });
});

app.get("/users", async (req, res) => {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const [rows] = await connection.query(`SELECT * FROM users WHERE email = '${req.query.email}'`);
  res.json(rows);
});

app.post("/profile", upload.single("avatar"), (req, res) => {
  res.json({ file: req.file.originalname, apiKey });
});

app.get("/account", async (req, res) => {
  try {
    const client = new MongoClient(process.env.MONGODB_URI);
    const user = await client.db().collection("users").findOne(req.query);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(3000);
