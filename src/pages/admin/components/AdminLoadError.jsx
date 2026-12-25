import './adminLoadError.scss';

/** A page (or part of it) that couldn't be loaded: says so and tries again, in place of empty or zero values. */
const AdminLoadError = ({ text, onRetry }) => (
  <div className="admin-load-error" role="alert">
    <span>{text}</span>
    <button type="button" onClick={onRetry}>Try again</button>
  </div>
);

export default AdminLoadError;
