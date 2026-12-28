/*
 * Numbers that drawing code calculates with. Each copies the token named
 * beside it in tokens.css, so change both together.
 */
export const TOY_SIZE = 96; // --toy-size
/** A toy with its labels: what can be pressed, and where the focus ring goes. */
export const TOY_AREA = { x: -20, y: -12, width: TOY_SIZE + 40, height: 182 };
/** From the top of a toy to just below its name, when it has no gauge. */
export const NAMED_HEIGHT = TOY_SIZE + 32;
export const MAT_CELL = 24; // --mat-cell
export const LINE_GAP = 8; // --space-2
export const TRAVEL_SECONDS = 1.2; // --motion-travel
export const FALL_SECONDS = 0.7; // --motion-fall
