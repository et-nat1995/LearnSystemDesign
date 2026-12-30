import type { Source } from "../../lesson/Section";

/* What the lesson's claims rest on. Each page was read when the lesson was written, in December 2026. */

export const loadLeveling: Source = {
  publisher: "Microsoft",
  title: "Queue-Based Load Leveling pattern",
  url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling",
};
export const competingConsumers: Source = {
  publisher: "Microsoft",
  title: "Competing Consumers pattern",
  url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers",
};
export const requestReply: Source = {
  publisher: "Microsoft",
  title: "Asynchronous Request-Reply pattern",
  url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply",
};
export const queueBacklogs: Source = {
  publisher: "Amazon Builders' Library",
  title: "Avoiding insurmountable queue backlogs",
  url: "https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/",
};
export const safeRetries: Source = {
  publisher: "Amazon Builders' Library",
  title: "Making retries safe with idempotent APIs",
  url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
};
export const visibilityTimeout: Source = {
  publisher: "AWS",
  title: "Amazon SQS visibility timeout",
  url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html",
};
export const atLeastOnce: Source = {
  publisher: "AWS",
  title: "Amazon SQS at-least-once delivery",
  url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html",
};
export const deadLetters: Source = {
  publisher: "AWS",
  title: "Using dead-letter queues in Amazon SQS",
  url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html",
};
export const queuePricing: Source = {
  publisher: "AWS",
  title: "Amazon SQS pricing",
  url: "https://aws.amazon.com/sqs/pricing/",
};
