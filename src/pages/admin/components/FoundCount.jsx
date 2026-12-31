import { num } from '../adminApi';

const FEW = 5; // as in the backend's admin-demand.service.ts

/** How many candidates a search found, or have what is searched for: red for nobody, gold for a few. */
const FoundCount = ({ n }) => <b className={n === 0 ? 'red' : n < FEW ? 'gold' : undefined}>{n === 0 ? 'Nobody' : num(n)}</b>;

export default FoundCount;
