import { env } from "../config/env.js";
import { createPool } from "./createPool.js";

export const pool = createPool(env.databaseUrl);
