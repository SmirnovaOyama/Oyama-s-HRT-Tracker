// What a device may hand the server for its reminders, shared so the app never
// sends a list the server would turn down.

/** Times are rounded to this many seconds, which is also how often the sender runs. */
export const REMINDER_STEP_S = 5 * 60;
/** How far ahead a device sends its times. Past this, reminders stop until the app is opened. */
export const REMINDER_HORIZON_S = 60 * 24 * 60 * 60;
/**
 * How far ahead a single time may be. Each medicine's next dose is sent even
 * when it lies past the horizon, up to the longest rhythm a plan offers
 * (MAX_EVERY_DAYS in src/utils/plan.ts) with the rest of that day to spare.
 */
export const REMINDER_REACH_S = 182 * 24 * 60 * 60;
export const MAX_REMINDER_TIMES = 1000;
/** Random bytes in a device's key. */
export const REMINDER_KEY_BYTES = 32;
