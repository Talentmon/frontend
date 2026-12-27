import { filtersToFrontend, savedFilterView } from '../company/candidate-search-dashboard/candidateSearchApi';
import {
  AVAILABILITY_OPTIONS,
  CANDIDATE_STATUS_OPTIONS,
  EDUCATION_OPTIONS,
  JOB_TYPE_OPTIONS,
  WORK_MODE_OPTIONS,
  optionLabel,
  salaryChipLabel,
} from '../company/candidate-filters/commonFilters';
import { experienceActive, experienceLabel } from 'utils/experienceRange';

// "Select all" can put a whole category in one search.
const NAMED = 6;

const several = (names = [], word = 'or') => {
  const shown = names.slice(0, NAMED);
  const rest = names.length - shown.length;
  return rest ? `${shown.join(', ')} ${word} ${rest} more` : shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} ${word} ${shown.at(-1)}`;
};
const joinedBy = (mode) => (mode === 'all' ? 'and' : 'or');

/**
 * A kept search in words, one `{ label, text }` per filter that was on:
 * "Skills: React or Vue.js", "City: Belgrade", "Experience: 3+ years".
 * `filters` as the backend keeps them (its SearchFiltersDto).
 */
export function searchInWords(filters) {
  const f = filtersToFrontend(filters);
  const labels = (options, values) => several((values || []).map((value) => optionLabel(options, value)));
  const languages = (f.languages || []).map((entry) => (entry.levels?.length ? `${entry.name} (${entry.levels.join(', ')})` : entry.name));
  return [
    ['Position', f.position],
    ['Skills', several(f.skills, joinedBy(f.skillsMatch))],
    ['Skills in', several(f.skillCategory)],
    ['City', several(f.location)],
    ['Country', several(f.country)],
    ['Experience', experienceActive(f.experience) && experienceLabel(f.experience)],
    ['Salary', (f.salary?.min || f.salary?.max) && salaryChipLabel(f.salary, savedFilterView(filters))],
    ['Languages', several(languages, joinedBy(f.languagesMatch))],
    // With subindustries picked, Search goes by them alone.
    f.subIndustry?.length ? ['Subindustry', several(f.subIndustry)] : ['Industry', several(f.industry)],
    ['Education', labels(EDUCATION_OPTIONS, f.education)],
    ['Certificates', several(f.certName, joinedBy(f.certMatch)) || (f.hasCertifications && 'at least one')],
    ['Certificate family', several(f.certFamily)],
    ['Certificate issuer', several(f.certIssuer)],
    ['Status', f.status && optionLabel(CANDIDATE_STATUS_OPTIONS, f.status)],
    ['Job type', labels(JOB_TYPE_OPTIONS, f.jobType)],
    ['Work mode', labels(WORK_MODE_OPTIONS, f.workMode)],
    ['Available', f.availability && optionLabel(AVAILABILITY_OPTIONS, f.availability)],
    ['Relocation', f.relocationReady && 'open to it'],
    ['Business travel', f.travelReady && 'open to it'],
  ]
    .filter(([, text]) => text)
    .map(([label, text]) => ({ label, text }));
}
