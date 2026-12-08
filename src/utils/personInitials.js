// An unlocked candidate without a photo shows their initials (as the Purchased table always did),
// not the grey "no image" picture.

/** A real photo URL, not empty and not the "no image" fallback. */
export const hasPhoto = (src) => !!src && !String(src).includes('no_image');

/** "Jelena Nikolić" → "JN". */
export const initialsOf = (name = '') =>
  String(name).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
