import { createContext, useContext } from 'react';

/** The filters' fields as they are now, searched or not: `[draft, setDraft]`, the same for the filters and the start panel. */
export const SearchDraftContext = createContext(null);
export const useSearchDraft = () => useContext(SearchDraftContext);
