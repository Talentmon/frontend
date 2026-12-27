import Icon from 'components/AppIcon';
import '../styles.scss';

/** A page (or part of it) that couldn't be loaded: says so and tries again, in place of empty or zero values. */
const AdminLoadError = ({ text, onRetry }) => (
  <div className="admin-load-error" role="alert">
    <Icon name="CloudOff" size={20} />
    <span>{text}</span>
    <button type="button" className="btn-no" onClick={onRetry}>Try again</button>
  </div>
);

export default AdminLoadError;
