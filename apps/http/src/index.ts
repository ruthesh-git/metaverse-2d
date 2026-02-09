import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { router } from "./routes/v1/index.js";

// Load environment variables
dotenv.config();

const app = express();

// CORS middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use("/api/v1", router);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 HTTP Server running on port ${PORT}`);
});