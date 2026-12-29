/** ['Serbia', 'Ireland', 'Spain'] → "Serbia, Ireland and Spain". */
export const listed = (names) => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
