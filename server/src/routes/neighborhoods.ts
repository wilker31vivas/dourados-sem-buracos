import { Router } from "express";
import { listNeighborhoodsHandler } from "../controllers/reportController.js";

export const neighborhoodsRouter = Router();

neighborhoodsRouter.get("/neighborhoods", listNeighborhoodsHandler);
