// A module that throws while loading.
if (Date.now() > 0) throw new Error("fixture engine is broken on purpose");
export const engine = {};
