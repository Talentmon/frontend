import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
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

  useEffect(() => {
    if (query.length < SHORTEST) return undefined;
    let current = true;
    findAccounts(query)
      .then((accounts) => current && setFound({ query, accounts }))
      .catch(() => current && setFound({ query, failed: true }));
    return () => { current = false; };
  }, [query]);

  const answer = query.length >= SHORTEST && found?.query === query ? found : null;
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
          {answer?.accounts?.length > 0 && (
            <ul className="accounts">
              {answer.accounts.map((a) => (
                <li key={a.id}><button type="button" className="account" onClick={() => onPick(a)}><Account account={a} /></button></li>
              ))}
            </ul>
          )}
          {answer && !answer.accounts?.length && <p className="muted small" role="status">{answer.failed ? 'The search didn’t work. Please try again.' : 'Nobody by that name or email.'}</p>}
        </div>
      )}
    </ContentSwap>
  );
};

export default AccountPicker;
