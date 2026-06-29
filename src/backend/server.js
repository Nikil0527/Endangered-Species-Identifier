// must run first: visionService reads GOOGLE_APPLICATION_CREDENTIALS at import time
import "dotenv/config";
import dns from "dns";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import identifyRouter from "./routes/identify.js";
import speciesRouter from "./routes/species.js";
import wikiRouter from "./routes/wiki.js";

// some Windows/network setups break Node's SRV lookup for mongodb+srv:// URIs;
// pointing at public DNS resolvers fixes it without changing the connection string.
// Linux hosts (Render, etc.) resolve SRV records fine natively, and forcing public
// DNS there can route to Atlas shard hosts that fail the TLS handshake instead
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

// connect to the DB before accepting traffic so requests never hit a dead connection
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
