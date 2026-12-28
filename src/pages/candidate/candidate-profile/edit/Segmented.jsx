import useSlidingThumb from 'hooks/useSlidingThumb';

/** Buttons side by side, one of them on; the white thumb slides to it. `options`: { value, label }. */
const Segmented = ({ options, value, onChange, ...label }) => (
  <div className="ed-seg" role="radiogroup" ref={useSlidingThumb(value)} {...label}>
    {options.map((o) => (
      <button key={o.value} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
        {o.label}
      </button>
    ))}
  </div>
);

export default Segmented;
