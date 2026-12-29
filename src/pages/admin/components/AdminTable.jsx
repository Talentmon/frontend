import { useState } from 'react';
import { useNavigate } from 'react-router';
import Icon from 'components/AppIcon';
import ContentSwap from 'components/ui/ContentSwap';
import Unfold from 'components/ui/Unfold';
import { cn } from 'utils/cn';
import { useListPlace } from '../listAddress';
import { Empty } from './PageParts';

const isEmpty = (key) => key === null || key === undefined || key === '';

/** Rows with nothing to sort by stay last whichever way the rest go (as compareEmptyLast on the backend). */
const compare = (a, b, dir) => {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) - isEmpty(b);
  const order = typeof a === 'string' ? a.localeCompare(b, 'en', { sensitivity: 'base' }) : a - b;
  return dir === 'desc' ? -order : order;
};

const FLIP = { asc: 'desc', desc: 'asc' };
const ARIA_SORT = { asc: 'ascending', desc: 'descending' };

/** Counts the changes of what's shown: `grown`, only more rows at the end ("Show more"), and `turned`, any other. */
const useChanges = (look, keys) => {
  const [was, setWas] = useState({ look, keys, turned: 0, grown: 0 });
  const begins = was.look === look && was.keys.every((key, i) => key === keys[i]);
  if (begins && was.keys.length === keys.length) return was;
  const now = { look, keys, turned: was.turned + (begins ? 0 : 1), grown: was.grown + (begins ? 1 : 0) };
  setWas(now);
  return now;
};

/**
 * A list, each row a card of its own. A click on a column's name sorts by it, a second one turns it round, a third
 * one brings back the order the list came in.
 *
 * columns: [{ id, label, cell: (row) => node, sortBy, desc, right, width }]
 *   sortBy: what the column sorts by, `(row) => value`. Without it the name isn't a button.
 *   desc: the first click puts the largest (or the newest) on top.
 * sort, onSort: for a page that keeps the order itself, { id, dir } or null. `presorted` rows came in that order from
 *   the server, and any true value will do for sortBy.
 * opens: (row) => the address of the page a row opens; its link is in the first column as well.
 * size: 'wide' or 'narrow', how wide the table stays before it scrolls sideways on small screens.
 * limit: show only this many of the rows, the first ones in the order picked.
 * foot: a line under the rows.
 *
 * Another order, a filter, a row gone: the old rows melt into the new ones. More rows at the end slide open.
 */
const AdminTable = ({ label, columns, rows, rowKey = (row) => row.id, sort: givenSort, onSort, presorted, opens, size, limit, foot, empty, emptyIcon = 'Search' }) => {
  const navigate = useNavigate();
  const place = useListPlace();
  const [ownSort, setOwnSort] = useState(null);
  const sort = onSort ? givenSort : ownSort;

  const sortColumn = !presorted && sort && columns.find((column) => column.id === sort.id);
  const sorted = sortColumn ? [...rows].sort((a, b) => compare(sortColumn.sortBy(a), sortColumn.sortBy(b), sort.dir)) : rows;
  const shown = sorted.slice(0, limit);
  const { turned, grown } = useChanges(rows.length ? columns.map((column) => column.id).join() : empty, shown.map(rowKey));

  const sortByColumn = (column) => {
    const first = column.desc ? 'desc' : 'asc';
    const next = sort?.id !== column.id ? { id: column.id, dir: first } : sort.dir === first ? { id: column.id, dir: FLIP[first] } : null;
    (onSort || setOwnSort)(next);
  };
  // The name is a link of its own, for the keyboard and a new tab; selecting text in a row isn't a click on it.
  const openRow = (e, row) => {
    if (e.target.closest('a, button') || window.getSelection()?.toString()) return;
    navigate(opens(row), { state: place });
  };

  return (
    <ContentSwap id={turned}>
      <Unfold when={grown}>
        {!rows.length ? <div className="card tray-empty"><Empty icon={emptyIcon}>{empty}</Empty></div> : (
          <div className="tray">
            <div className="tray-scroll">
              <table className={cn('table', size)} aria-label={label}>
                <thead>
                  <tr>
                    {columns.map((column) => {
                      const dir = sort?.id === column.id ? sort.dir : null;
                      const sortable = column.sortBy && rows.length > 1;
                      return (
                        <th key={column.id} scope="col" className={column.right ? 'right' : undefined} style={{ width: column.width }} aria-sort={sortable && dir ? ARIA_SORT[dir] : undefined}>
                          {sortable ? (
                            <button type="button" className={cn('sort', dir && 'on')} onClick={() => sortByColumn(column)}>
                              {column.label}
                              <Icon name={dir === 'asc' ? 'ArrowUp' : dir === 'desc' ? 'ArrowDown' : 'ArrowUpDown'} size={14} aria-hidden="true" />
                            </button>
                          ) : column.label}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((row) => (
                    <tr key={rowKey(row)} className={opens ? 'opens' : undefined} onClick={opens && ((e) => openRow(e, row))}>
                      {columns.map((column, i) => {
                        const className = column.right ? 'right' : undefined;
                        return i === 0
                          ? <th key={column.id} scope="row" className={className}>{column.cell(row)}</th>
                          : <td key={column.id} className={className}>{column.cell(row)}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {foot}
      </Unfold>
    </ContentSwap>
  );
};

export default AdminTable;
