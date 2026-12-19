// The shared logger: new logs go through it, not a bare `console` call (C19
// moves the remaining ones onto it). Debug lines are hidden unless the
// browser console shows the "Verbose" level.
export const logger = {
  debug: (...data: unknown[]) => console.debug(...data),
};
