import type { Chapter, ComingSoon } from "../course/chapter";
import { caching } from "./caching/chapter";
import { queues } from "./queues/chapter";
import { scalingAndLoadBalancing } from "./scaling-and-load-balancing/chapter";

/** The Chapters, in the order they appear on the Course Map. */
export const chapters: Chapter[] = [scalingAndLoadBalancing, caching, queues];
export const comingSoon: ComingSoon[] = [{ title: "Replicas and sharding" }, { title: "Handling failure" }, { title: "Rate limiting" }];
