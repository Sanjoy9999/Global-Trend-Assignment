import express from "express";
import cors from "cors";
import { getCarts, getCartById } from "./controllers/data.controller.js";

const app = express();
const allowedOrigin = process.env.ORIGIN || "*";

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.get("/", (req, res) => {
  res.send("Server is running...");
});

app.get("/carts", getCarts);
app.get("/carts/:id", getCartById);

export default app;
