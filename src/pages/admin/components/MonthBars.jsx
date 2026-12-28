import { cn } from 'utils/cn';
import { monthName, monthTitle } from '../adminApi';

// Below this share of the tallest column there is no room for parts: the column takes the colour of the largest one.
const TOO_SHORT = 0.08;

/**
 * One column per calendar month, a month with nothing in it included. A column
 * is one amount or a stack of its parts (`series`, from the baseline up); the
 * whole amount stands on top, the parts show on hover and keyboard focus.
 *
 * months: [{ month: '2026-12', <series key>: number, … }], the running month last.
 * series: [{ key, label, className }]. format: how an amount reads on the column, details: in the box that shows on hover.
 */
const MonthBars = ({ months, series, format, details = format }) => {
  const totalOf = (m) => series.reduce((sum, s) => sum + m[s.key], 0);
  const max = Math.max(...months.map(totalOf), 1);

  return (
    <>
      <div className="chart">
        {months.map((m, i) => {
          const total = totalOf(m);
          const parts = series.filter((s) => m[s.key] > 0);
          const drawn = total / max < TOO_SHORT ? [...parts].sort((a, b) => m[b.key] - m[a.key]).slice(0, 1) : [...parts].reverse();
          const title = `${monthTitle(m.month)}${i === months.length - 1 ? ' · so far' : ''}`;
          return (
            <div
              className="month"
              key={m.month}
              role="img"
              tabIndex={0}
              aria-label={[`${title}: ${details(total)}`, ...(series.length > 1 ? parts.map((s) => `${s.label}: ${format(m[s.key])}`) : [])].join('. ')}
            >
              <span className={cn('month-value', !total && 'none')}>{format(total)}</span>
              {total > 0 && (
                <span className="month-bar" style={{ '--part': total / max }}>
                  {drawn.map((s) => <i key={s.key} className={s.className} style={{ flexGrow: m[s.key] }} />)}
                </span>
              )}
              <span className="month-tip">
                <b>{title}</b>
                {series.length > 1
                  ? parts.map((s) => <span className="month-part" key={s.key}><i className={cn('square', s.className)} />{s.label}<b>{format(m[s.key])}</b></span>)
                  : <span>{details(total)}</span>}
                {series.length > 1 && !total && <span>{details(0)}</span>}
              </span>
            </div>
          );
        })}
      </div>
      <div className="month-names" aria-hidden="true">
        {months.map((m, i) => <span key={m.month} className={i === months.length - 1 ? 'now' : undefined}>{monthName(m.month)}</span>)}
      </div>
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => <span key={s.key}><i className={cn('square', s.className)} />{s.label}</span>)}
        </div>
      )}
    </>
  );
};

export default MonthBars;
