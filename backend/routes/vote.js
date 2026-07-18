const express = require("express");
const db = require("../db");

const router = express.Router();

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).send("Not logged in");
  }
  next();
}

function requireEC(req, res, next) {
  if (!req.session.user || req.session.user.role !== "ec") {
    return res.status(403).send("Access denied");
  }
  next();
}

router.get("/referendums", requireLogin, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT referendum_id, text, description FROM referendum WHERE status = 'open'"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.get("/referendum/:id/options", requireLogin, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM referendum_options WHERE referendum_id = ?",
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.post("/vote", requireLogin, async (req, res) => {
  const { referendum_id, option_id } = req.body;
  const voterEmail = req.session.user.email;

  try {
    const [[ref]] = await db.query(
      "SELECT status FROM referendum WHERE referendum_id = ?",
      [referendum_id]
    );

    if (!ref || ref.status !== "open") {
      return res.status(400).send("Referendum is not open for voting");
    }

    await db.query(
      "INSERT INTO votes (voter_email, referendum_id, option_id) VALUES (?, ?, ?)",
      [voterEmail, referendum_id, option_id]
    );

    res.send("Vote recorded");
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).send("You have already voted");
    }
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.get("/ec/referendums", requireLogin, requireEC, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT referendum_id, text, description, status FROM referendum"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.post("/ec/referendum", requireLogin, requireEC, async (req, res) => {
  const { text, description } = req.body;

  try {
    await db.query(
      "INSERT INTO referendum (text, description, status) VALUES (?, ?, 'draft')",
      [text, description]
    );
    res.send("Referendum created");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.put("/ec/referendum/:id", requireLogin, requireEC, async (req, res) => {
  const { text, description } = req.body;

  try {
    const [[ref]] = await db.query(
      "SELECT status FROM referendum WHERE referendum_id = ?",
      [req.params.id]
    );

    if (ref.status !== "draft") {
      return res.status(400).send("Cannot edit once opened");
    }

    await db.query(
      "UPDATE referendum SET text = ?, description = ? WHERE referendum_id = ?",
      [text, description, req.params.id]
    );

    res.send("Referendum updated");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.put("/ec/referendum/:id/open", requireLogin, requireEC, async (req, res) => {
  try {
    await db.query(
      "UPDATE referendum SET status = 'open' WHERE referendum_id = ?",
      [req.params.id]
    );
    res.send("Referendum opened");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.put("/ec/referendum/:id/close", requireLogin, requireEC, async (req, res) => {
  try {
    await db.query(
      "UPDATE referendum SET status = 'closed' WHERE referendum_id = ?",
      [req.params.id]
    );
    res.send("Referendum closed");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.get("/results", requireLogin, requireEC, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        r.referendum_id,
        r.text AS referendum,
        r.status,
        o.option_text AS optionText,
        COUNT(v.option_id) AS votes
      FROM referendum r
      JOIN referendum_options o ON r.referendum_id = o.referendum_id
      LEFT JOIN votes v ON v.option_id = o.opt_id
      GROUP BY r.referendum_id, o.opt_id
      ORDER BY r.referendum_id;
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.post("/ec/referendum/:id/options", requireLogin, requireEC, async (req, res) => {
  const { options } = req.body; 
  const refId = req.params.id;

  if (!Array.isArray(options) || options.length < 2) {
    return res.status(400).send("At least two options are required");
  }

  try {
    for (const text of options) {
      await db.query(
        "INSERT INTO referendum_options (referendum_id, option_text) VALUES (?, ?)",
        [refId, text]
      );
    }
    res.send("Options added");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});


module.exports = router;
