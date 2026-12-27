import { Link } from 'react-router';
import { companyVisual } from '../adminApi';

/** A company in a table: its letter tile and its name, which opens its page. `children` go under the name.
 *  In a list whose rows open the page too, the click stays with the link (a new tab opens only the tab). */
const CompanyLink = ({ company, children }) => {
  const visual = companyVisual(company.id, company.name);
  return (
    <div className="co-cell">
      <span className="co-logo" style={{ background: visual.color }}>{visual.initial}</span>
      <div>
        <Link className="co-link" to={`/admin/companies/${company.id}`} onClick={(e) => e.stopPropagation()}>{company.name}</Link>
        {children}
      </div>
    </div>
  );
};

export default CompanyLink;
