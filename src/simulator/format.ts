export const whole = (value: number) => Math.round(value).toLocaleString("en");
export const dollars = (value: number) => `$${whole(value)}`;
