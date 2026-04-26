import "dotenv/config";
import app from "./app";
import { pool } from "./config/db";
import { logger } from "./utils/logger";

const PORT = parseInt(process.env.PORT || "3000", 10);

async function bootstrap() {
  try {
    // Verify DB connection
    await pool.query("SELECT 1");
    logger.info("Database connection established");

    app.listen(PORT, () => {
      logger.info(`Server running on http://localhost:${PORT}`);
      logger.info(`Swagger docs at http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    logger.error("Failed to start server", err);
    process.exit(1);
  }
}

bootstrap();
