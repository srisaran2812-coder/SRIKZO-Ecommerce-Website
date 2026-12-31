const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/product"));
app.use("/api/orders", require("./routes/order"));

app.get("/", (req, res) => {
  res.send("E-Commerce Backend Running");
});

const PORT = process.env.PORT || 5000;

db.getConnection()
  .then((connection) => {
    console.log("MySQL Connected");
    connection.release();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.log("Database connection error:", err.message);
  });