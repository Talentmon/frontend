import { createContext, useContext, useEffect, useState } from 'react';
import AppLayout from 'components/ui/AppLayout';
import AdminAppBar from './AdminAppBar';
import { AdminToastProvider } from './AdminToast';
import '../styles.scss'; // the --adp-* colours and what the admin pages share, before each page's own styles

const AdminBarContext = createContext(() => {});

/**
 * The admin bar stays mounted between admin pages and loads its own name and
 * counts. A page that knows them better hands them over: Settings the name
 * being typed, Companies, Suggestions, Reviews and Support their live counts. Leaving the page
 * gives the bar its own values back.
 */
export const useAdminBar = ({ name, pendingMatches, newSuggestions, openReports, openSupport }) => {
  const setOverrides = useContext(AdminBarContext);
  useEffect(() => {
    setOverrides({ name, pendingMatches, newSuggestions, openReports, openSupport });
  }, [setOverrides, name, pendingMatches, newSuggestions, openReports, openSupport]);
  useEffect(() => () => setOverrides({}), [setOverrides]);
};

// Shell of every admin page: the admin bar on top, the page scrolling under it.
const AdminLayout = () => {
  const [overrides, setOverrides] = useState({});
  return (
    <AdminBarContext.Provider value={setOverrides}>
      {/* The browser tab says just "Talentmon", as on the company side; the pages set no title of their own. */}
      <title>Talentmon</title>
      <AdminToastProvider>
        <AppLayout header={<AdminAppBar {...overrides} />} />
      </AdminToastProvider>
    </AdminBarContext.Provider>
  );
};

export default AdminLayout;
