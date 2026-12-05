// A sim that throws while loading.
if (Date.now() > 0) throw new Error("fixture sim is broken on purpose");
export const sim = {};
