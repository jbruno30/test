import { Router } from "express";
import { listProducts, searchProducts } from "../store.js";

export const catalogRouter = Router();

catalogRouter.get("/", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const products = q.trim() ? searchProducts(q.trim()) : listProducts();
  res.json({ products });
});
