import type { Part } from "../../simulator/layout";
import * as shared from "../parts";

/** Slower than the first Chapter's, because this app asks more of it. That makes it the bottleneck here. */
export const database: Part = { ...shared.database, capacity: 600, delayMs: 60 };
export { cache, loadBalancer, server } from "../parts";
