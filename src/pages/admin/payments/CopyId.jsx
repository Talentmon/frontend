import { useEffect, useState } from 'react';
import Icon from 'components/AppIcon';

/** A Paddle ID, copied on a click. */
const CopyId = ({ id }) => {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="btn compact"
      title={`Copy ${id}, then search for it in Paddle → Transactions`}
      aria-label={`Copy Paddle ID ${id}`}
      onClick={() => navigator.clipboard?.writeText(id).then(() => setCopied(true), () => {})}
    >
      {copied ? 'Copied' : `${id.slice(0, 9)}…${id.slice(-4)}`}
      <Icon name={copied ? 'Check' : 'Copy'} size={15} />
    </button>
  );
};

export default CopyId;
