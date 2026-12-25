import type { Chapter, ComingSoon } from "../course/chapter";
import { scalingAndLoadBalancing } from "./scaling-and-load-balancing/chapter";

/** The Chapters, in the order they appear on the Course Map. */
export const chapters: Chapter[] = [scalingAndLoadBalancing];
export const comingSoon: ComingSoon[] = [{ title: "Caching" }, { title: "Queues" }];
