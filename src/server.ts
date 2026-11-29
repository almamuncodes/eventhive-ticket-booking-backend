import app from "./app";
import config from "./config";
import { initDB } from "./db";

const main = async () => {
  await initDB();

  app.listen(config.port, () => {
    console.log(`EVENTHIVE SERVER RUN ON PORT ${config.port}`);
  });
};

main();

