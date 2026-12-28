import { useEffect, useState } from 'react';
import { getMe } from './adminApi';

/** An analyst reads everything; owners and admins also decide and put things right. False until it's known. */
const useCanEdit = () => {
  const [canEdit, setCanEdit] = useState(false);
  useEffect(() => {
    getMe().then((me) => setCanEdit(me.role !== 'ANALYST')).catch(() => {});
  }, []);
  return canEdit;
};

export default useCanEdit;
