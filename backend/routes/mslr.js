const express = require("express");
const db = require("../db");

const router = express.Router();

router.get("/referendums", async (req, res) => {
  const status = req.query.status;

  if (!status) {
    return res.status(400).json({ error: "Status query is required" });
  }

  try {
    const [refs] = await db.query(
      "SELECT * FROM referendum WHERE status = ?",
      [status]
    );

    const result = [];

    for (const ref of refs) {
      const [opts] = await db.query(`
        SELECT 
          o.opt_id,
          o.option_text,
          COUNT(v.option_id) AS votes
        FROM referendum_options o
        LEFT JOIN votes v ON v.option_id = o.opt_id
        WHERE o.referendum_id = ?
        GROUP BY o.opt_id
      `, [ref.referendum_id]);

      result.push({
        referendum_id: String(ref.referendum_id),
        status: ref.status,
        referendum_title: ref.text,
        referendum_desc: ref.description,
        referendum_options: {
          options: opts.map(o => ({
            [o.opt_id]: o.option_text,
            votes: String(o.votes)
          }))
        }
      });
    }

    res.json({ Referendums: result });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/referendum/:id", async (req, res) => {
  try {
    const [[ref]] = await db.query(
      "SELECT * FROM referendum WHERE referendum_id = ?",
      [req.params.id]
    );

    if (!ref) {
      return res.status(404).json({ error: "Referendum not found" });
    }

    const [opts] = await db.query(`
      SELECT 
        o.opt_id,
        o.option_text,
        COUNT(v.option_id) AS votes
      FROM referendum_options o
      LEFT JOIN votes v ON v.option_id = o.opt_id
      WHERE o.referendum_id = ?
      GROUP BY o.opt_id
    `, [ref.referendum_id]);

    res.json({
      referendum_id: String(ref.referendum_id),
      status: ref.status,
      referendum_title: ref.text,
      referendum_desc: ref.description,
      referendum_options: {
        options: opts.map(o => ({
          [o.opt_id]: o.option_text,
          votes: String(o.votes)
        }))
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
