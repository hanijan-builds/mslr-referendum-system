const express = require("express");
const session = require("express-session");
const path = require("path");

const authRoutes = require("./routes/auth");
const voteRoutes = require("./routes/vote");
const mslrRoutes = require("./routes/mslr");

const app = express();

app.use(express.json());

app.use(session({
  secret: "mslr-secret-key",
  resave: false,
  saveUninitialized: false
}));

app.use(express.static(path.join(__dirname, "../frontend")));

app.use("/auth", authRoutes);
app.use("/vote", voteRoutes);
app.use("/mslr", mslrRoutes);   

app.get("/me", (req, res) => {
  if (!req.session.user) {
    return res.status(401).end();
  }
  res.json(req.session.user);
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
