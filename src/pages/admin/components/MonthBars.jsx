import { monthName, monthTitle } from '../adminApi';

// Below this share of the tallest column there is no room for parts: the column takes the colour of the largest one.
const TOO_SHORT = 0.08;

/**
 * One column per calendar month, a month with nothing in it included. A column
 * is one amount or a stack of its parts (`series`, from the baseline up); the
 * whole amount stands on top, the parts show on hover and keyboard focus.
 *
 * months: [{ month: '2026-12', <series key>: number, … }], the running month last.
 * series: [{ key, label, className }]
 */
const MonthBars = ({ months, series, format }) => {
  const totalOf = (m) => series.reduce((sum, s) => sum + m[s.key], 0);
  const max = Math.max(...months.map(totalOf), 1);
  const shown = series.filter((s) => months.some((m) => m[s.key] > 0));

  return (
    <>
      <div className="mbars">
        {months.map((m, i) => {
          const total = totalOf(m);
          const parts = shown.filter((s) => m[s.key] > 0);
          const drawn = total / max < TOO_SHORT ? [...parts].sort((a, b) => m[b.key] - m[a.key]).slice(0, 1) : [...parts].reverse();
          const running = i === months.length - 1;
          const title = `${monthTitle(m.month)}${running ? ', so far' : ''}`;
          const details = parts.length > 1 ? parts.map((s) => `${s.label}: ${format(m[s.key])}`) : [];
          return (
            <div
              className={`mcol${running ? ' running' : ''}${total ? '' : ' none'}`}
              key={m.month}
              role="img"
              tabIndex={0}
              aria-label={[`${title}: ${format(total)}`, ...details].join('. ')}
            >
              <div className="mplot">
                <span className="mv">{format(total)}</span>
                {total > 0 && (
                  <div className="mstack" style={{ '--part': total / max }}>
                    {drawn.map((s) => <i key={s.key} className={s.className} style={{ flexGrow: m[s.key] }} />)}
                  </div>
                )}
              </div>
              <span className="mx">{monthName(m.month)}</span>
              <div className="mtip">
                <b>{format(total)}</b>
                <span>{title}</span>
                {parts.length > 1 && parts.map((s) => (
                  <span className="mrow" key={s.key}><i className={s.className} /><b>{format(m[s.key])}</b> {s.label}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {shown.length > 1 && (
        <div className="mlegend">
          {shown.map((s) => <span key={s.key}><i className={s.className} />{s.label}</span>)}
        </div>
      )}
    </>
  );
};

export default MonthBars;
