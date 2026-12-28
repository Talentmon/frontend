import { Link } from 'react-router';
import { useListPlace } from '../listAddress';
import { Avatar } from './PageParts';

/** A company in a list: its logo or letter tile and its name, which opens its page. `children` go under the name. */
const CompanyLink = ({ company, children }) => {
  const place = useListPlace();
  return (
    <div className="who-cell">
      <Avatar id={company.id} name={company.name} logo={company.logoUrl} />
      <div>
        <Link className="name-link" to={`/admin/companies/${company.id}`} state={place}>{company.name}</Link>
        {children}
      </div>
    </div>
  );
};

export default CompanyLink;
