import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Skeleton, { BoneRows } from 'components/ui/Skeleton';
import { findAccounts } from '../adminApi';
import { Avatar, Badge, SearchField } from '../components/PageParts';
import { useTypedSearch } from '../listAddress';

export const KIND = { COMPANY: 'Company', CANDIDATE: 'Candidate' };
const SHORTEST = 2;

const Account = ({ account, children }) => (
  <>
    <Avatar id={account.id} name={account.name} />
    <span className="account-text"><b>{account.name}</b><span className="sub">{account.email}</span></span>
    <Badge tone={account.kind === 'COMPANY' ? 'blue' : 'green'}>{KIND[account.kind]}</Badge>
    {children}
  </>
);

/** Finds the one company or candidate to write to. `account`: the picked one, `{ kind, id, name, email }`. */
const AccountPicker = ({ account, onPick, disabled }) => {
  const [query, setQuery] = useState('');
  const [typed, setTyped] = useTypedSearch(query, setQuery);
  const [found, setFound] = useState(null); // { query, accounts }, or { query, failed }

  const short = query.length < SHORTEST;
  useEffect(() => {
    if (short) {
      setFound(null);
      return undefined;
    }
    let current = true;
    findAccounts(query)
      .then((accounts) => current && setFound({ query, accounts }))
      .catch(() => current && setFound({ query, failed: true }));
    return () => { current = false; };
  }, [query, short]);

  // While another search runs, what the last one found stays, faded.
  let results = null;
  if (short) results = true; // nothing under the field
  else if (!found) results = <Skeleton label="Searching…"><BoneRows rows={2} icon={38} end={76} h={60} /></Skeleton>;
  else if (found.query === query) {
    results = found.accounts?.length > 0 ? (
      <ul className="accounts">
        {found.accounts.map((a) => (
          <li key={a.id}><button type="button" className="account" onClick={() => onPick(a)}><Account account={a} /></button></li>
        ))}
      </ul>
    ) : <p className="muted small" role="status">{found.failed ? 'The search didn’t work. Please try again.' : 'Nobody by that name or email.'}</p>;
  }
  return (
    <ContentSwap id={!!account}>
      {account ? (
        <div className="account picked">
          <Account account={account}>
            <button type="button" className="btn compact quiet" disabled={disabled} onClick={() => onPick(null)} aria-label={`Pick another account than ${account.name}`}><Icon name="X" size={16} /></button>
          </Account>
        </div>
      ) : (
        <div className="account-search">
          <SearchField label="Name or email of a company or a candidate" value={typed} onChange={(e) => setTyped(e.target.value)} />
          <ContentSwap id={short ? 'short' : found?.query ?? 'first'}>{results && <div className={short ? undefined : 'account-results'}>{results}</div>}</ContentSwap>
        </div>
      )}
    </ContentSwap>
  );
};

export default AccountPicker;
