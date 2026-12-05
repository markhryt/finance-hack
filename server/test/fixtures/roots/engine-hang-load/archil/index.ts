// A module whose top-level await never finishes, so its import never settles.
await new Promise(() => {});
export const engine = {};
