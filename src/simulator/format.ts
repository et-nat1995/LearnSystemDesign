export const whole = (value: number) => Math.round(value).toLocaleString("en");
export const seconds = (value: number) => `${whole(value)} ${value === 1 ? "second" : "seconds"}`;
export const dollars = (value: number) => `$${whole(value)}`;
/** A share from 0 to 1, with one decimal place when it needs it. */
export const percent = (share: number) =>
  share.toLocaleString("en", { style: "percent", maximumFractionDigits: 1 });
