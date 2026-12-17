// The ui's one way to the browser console, so a log can be told apart from a
// leftover debugging line. Debug lines are hidden unless the console shows
// the "Verbose" level.
export const logger = {
  debug: (...data: unknown[]) => console.debug(...data),
  error: (...data: unknown[]) => console.error(...data),
};
