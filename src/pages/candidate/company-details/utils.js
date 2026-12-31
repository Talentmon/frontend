import { formatNumber } from 'utils/numbers';

/** "1 review", "4 reviews". */
export const plural = (n, one, many) => `${formatNumber(n)} ${n === 1 ? one : many}`;
