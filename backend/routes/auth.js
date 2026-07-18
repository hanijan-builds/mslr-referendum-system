const express = require("express");
const db = require("../db");
const bcrypt = require("bcrypt");

const router = express.Router();

router.post("/register", async (req, res) => {
  const { email, fullname, dob, password, scc } = req.body;

  try {
    const [[code]] = await db.query(
      "SELECT * FROM scc_code WHERE scc = ? AND used = 0",
      [scc]
    );

    if (!code) {
      return res.status(400).send("Invalid or already used SCC code");
    }

    const hash = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO voters (voter_email, fullname, dob, passwordhash, ssc) VALUES (?, ?, ?, ?, ?)",
      [email, fullname, dob, hash, scc]
    );

    await db.query(
      "UPDATE scc_code SET used = 1 WHERE scc = ?",
      [scc]
    );

    res.send("Registration successful");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    // EC login
    if (email === "ec@referendum.gov.sr") {
      if (password === "Shangrilavote&2025@") {
        req.session.user = { email, role: "ec" };
        return res.send("Login successful");
      }
      return res.status(401).send("Invalid credentials");
    }

    // Voter login
    const [[user]] = await db.query(
      "SELECT * FROM voters WHERE voter_email = ?",
      [email]
    );

    if (!user) {
      return res.status(401).send("Invalid credentials");
    }

    const match = await bcrypt.compare(password, user.passwordhash);
    if (!match) {
      return res.status(401).send("Invalid credentials");
    }

    req.session.user = { email, role: "voter" };
    res.send("Login successful");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy(err => {
    if (err) {
      console.error(err);
      return res.status(500).send("Logout failed");
    }
    res.clearCookie("connect.sid");
    res.send("Logged out");
  });
});

module.exports = router;
