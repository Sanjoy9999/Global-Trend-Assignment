import "./config.js";

import connectDB from "./src/db/mongodb.js";

import app from "./src/app.js";

const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.log("Error occurs ", error);
    process.exit(1);
  }
})();
