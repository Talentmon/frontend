import { Note } from './PageParts';

/** A part of a page that couldn't be loaded: says so and tries again, in place of empty or zero values. */
const AdminLoadError = ({ text, onRetry }) => (
  <Note tone="red" role="alert" action={<button type="button" className="btn compact" onClick={onRetry}>Try again</button>}>{text}</Note>
);

export default AdminLoadError;
