import { useEffect, useState } from 'react';
import { getMe } from './adminApi';

/** The admin's own role; null until it's known. */
const useRole = () => {
  const [role, setRole] = useState(null);
  useEffect(() => {
    getMe().then((me) => setRole(me.role)).catch(() => {});
  }, []);
  return role;
};

/** An analyst reads everything; owners and admins also decide and put things right. False until it's known. */
const useCanEdit = () => {
  const role = useRole();
  return !!role && role !== 'ANALYST';
};

/** What only the Owner does: opening Search in a country. */
export const useIsOwner = () => useRole() === 'OWNER';

export default useCanEdit;
