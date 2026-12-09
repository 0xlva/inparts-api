const express = require("express");
const sequelize = require("./config/database");
const routes = require("./routes/index");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json());

app.use("/api", routes);
app.get("/", (req, res) => {
  res.redirect("/api");
});

app.use((req, res) => {
  res.status(404).json({ error: "Not Found" });
});
app.use(errorHandler);

app.use((err, req, res, next) => {
  console.error(err.stack);
  console.error("SQL:", err.sql);
  res.status(500).json({ error: "Internal Server Error" });
});

const PORT = process.env.PORT || 3000;

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");

async function start() {
  try {
    await sequelize.authenticate();
    console.log("Connected to MySQL successfully!");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Unable to connect to the database:", error);
    process.exit(1);
  }
}
start();
