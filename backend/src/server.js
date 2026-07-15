require("dotenv").config();
const app = require("./app");

const PORT = process.env.PORT || 4000;

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set. Copy .env.example to .env and configure it.");
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`IMTSecure backend listening on http://localhost:${PORT}`);
});
