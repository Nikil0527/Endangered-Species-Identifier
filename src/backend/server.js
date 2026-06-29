// must run first: visionService reads GOOGLE_APPLICATION_CREDENTIALS at import time
import "dotenv/config";
import dns from "dns";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import identifyRouter from "./routes/identify.js";
import speciesRouter from "./routes/species.js";
import wikiRouter from "./routes/wiki.js";

// Windows-only: fixes SRV lookup for mongodb+srv:// URIs, but breaks Atlas TLS on Linux if applied there
if (process.platform === "win32") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/identify", identifyRouter);
app.use("/api/species", speciesRouter);
app.use("/api/wiki", wikiRouter);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
