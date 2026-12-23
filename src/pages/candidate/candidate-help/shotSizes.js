// Pixel size of each screenshot in public/candidate-help (made by scripts/candidate-help-screenshots.mjs,
// which prints these). Update the numbers when a screenshot is replaced.
const CANDIDATE_SHOT_SIZE = {
  '/candidate-help/add-section.webp': [1620, 1229],
  '/candidate-help/anonymous-cv.webp': [2160, 1350],
  '/candidate-help/companies.webp': [2160, 1350],
  '/candidate-help/company-details.webp': [2160, 1350],
  '/candidate-help/editor.webp': [2160, 1350],
  '/candidate-help/my-cv.webp': [2160, 1350],
  '/candidate-help/my-ratings.webp': [2160, 1350],
  '/candidate-help/privacy.webp': [1284, 1043],
  '/candidate-help/rating-form.webp': [900, 1313],
  '/candidate-help/reach.webp': [495, 258],
  '/candidate-help/search-gate.webp': [1710, 255],
  '/candidate-help/status.webp': [495, 638],
  '/candidate-help/strength.webp': [495, 555],
};

// The script shoots at this scale (its SCALE), so a CSS length × SHOT_SCALE = the shot's pixels.
export const SHOT_SCALE = 1.5;

// The app's modals have 24px corners (Add section .as-modal, the rating modal); their shots
// are cut out along them and framed the same way (Figure `radius`).
export const MODAL_RADIUS = 24 * SHOT_SCALE;

export default CANDIDATE_SHOT_SIZE;
