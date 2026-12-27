import type { Source } from "../../lesson/Section";

/* What the lesson's claims rest on. Each page was read when the lesson was written, in December 2026. */

const google = "Google SRE Book";

export const cascadingFailures: Source = {
  publisher: google,
  title: "Addressing cascading failures",
  url: "https://sre.google/sre-book/addressing-cascading-failures/",
};
export const handlingOverload: Source = {
  publisher: google,
  title: "Handling overload",
  url: "https://sre.google/sre-book/handling-overload/",
};
export const frontendBalancing: Source = {
  publisher: google,
  title: "Load balancing at the frontend",
  url: "https://sre.google/sre-book/load-balancing-frontend/",
};
export const loadShedding: Source = {
  publisher: "Amazon Builders' Library",
  title: "Using load shedding to avoid overload",
  url: "https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/",
};
export const elasticBalancing: Source = {
  publisher: "AWS",
  title: "How Elastic Load Balancing works",
  url: "https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html",
};
export const balancerPricing: Source = {
  publisher: "AWS",
  title: "Elastic Load Balancing pricing",
  url: "https://aws.amazon.com/elasticloadbalancing/pricing/",
};
export const nginxBalancing: Source = {
  publisher: "nginx",
  title: "Using nginx as HTTP load balancer",
  url: "https://nginx.org/en/docs/http/load_balancing.html",
};
export const autoscaling: Source = {
  publisher: "Microsoft",
  title: "Autoscaling",
  url: "https://learn.microsoft.com/en-us/azure/architecture/best-practices/auto-scaling",
};
export const scalingPartitioning: Source = {
  publisher: "Microsoft",
  title: "Scaling and partitioning",
  url: "https://learn.microsoft.com/en-us/azure/well-architected/performance-efficiency/scale-partition",
};
export const processes: Source = {
  publisher: "The Twelve-Factor App",
  title: "Processes",
  url: "https://12factor.net/processes",
};
export const concurrency: Source = {
  publisher: "The Twelve-Factor App",
  title: "Concurrency",
  url: "https://12factor.net/concurrency",
};
