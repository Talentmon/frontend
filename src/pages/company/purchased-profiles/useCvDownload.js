import { useRef, useState } from 'react';
import saveFile from 'utils/saveFile';
import { cvBodySections, cvContacts, cvPrefs } from '../candidate-search-dashboard/utils/cvHelpers';

// An unlocked candidate's CV as a PDF, made here in the browser from what the CV drawer shows.

// A PDF that's made sooner never flashes the spinner.
const SPINNER_DELAY_MS = 150;

const PLAIN = { đ: 'dj', Đ: 'Dj', ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', ß: 'ss', æ: 'ae', Æ: 'Ae', œ: 'oe', Œ: 'Oe' };

/** "CV_Ana_Petrovic.pdf": Latin letters without their marks, so every system keeps the name. */
export function cvFileName(name) {
  const plain = String(name || '')
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .replace(/[đĐøØłŁßæÆœŒ]/g, (letter) => PLAIN[letter])
    .replace(/[^\p{L}\p{M}\p{N}-]+/gu, '_')
    .slice(0, 80)
    .replace(/^_+|_+$/g, '');
  return `CV_${plain || 'candidate'}.pdf`;
}

async function cvPdf(candidate, salaryView) {
  // The PDF library (460 KB) and its fonts load with the first download only.
  const { cvPdfBlob } = await import('pages/candidate/candidate-profile/cv/pdf/CvPdf');
  return cvPdfBlob({
    name: candidate.name,
    role: candidate.position,
    years: candidate.experience,
    location: candidate.locationFull || candidate.location,
    contacts: cvContacts(candidate),
    prefs: cvPrefs(candidate, salaryView),
    sections: cvBodySections(candidate),
  });
}

/**
 * `download(candidate, salaryView)` saves the CV as a PDF and says so with `notify(message, type)`;
 * `making` holds the ids of the candidates whose PDF is taking a moment (a spinner on their button).
 */
export default function useCvDownload(notify) {
  const [making, setMaking] = useState([]);
  const running = useRef(new Set());

  const download = async (candidate, salaryView) => {
    const id = candidate?.id;
    if (!id || running.current.has(id)) return; // a second click while the first is on its way
    running.current.add(id);
    const slow = setTimeout(() => setMaking((ids) => [...ids, id]), SPINNER_DELAY_MS);
    try {
      saveFile(await cvPdf(candidate, salaryView), cvFileName(candidate.name));
      notify(`${candidate.name}'s CV has been downloaded`);
    } catch (error) {
      console.error('The CV PDF failed', error);
      // After a new version of the app its old files are gone: only a reload brings the new ones.
      notify('Could not make the PDF — reload the page and try again.', 'error');
    } finally {
      clearTimeout(slow);
      running.current.delete(id);
      setMaking((ids) => ids.filter((one) => one !== id));
    }
  };

  return { making, download };
}
