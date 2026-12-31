import { useState } from 'react';
import Icon from '../AppIcon';
import CreditCoin from './CreditCoin';
import { HEADER_FOCUS } from './headerStyles';
import BuyCreditsModal from 'pages/company/candidate-search-dashboard/components/BuyCreditsModal';
import { useCreditBalance } from 'lib/creditBalance';
import { formatNumber } from 'utils/numbers';

const CreditCounter = () => {
  const { balance: creditBalance, lowBalanceThreshold, loaded } = useCreditBalance();
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);

  // Until the balance arrives it shows a dash, not 0 with the low-balance warning.
  const isLowBalance = loaded && creditBalance <= lowBalanceThreshold;

  const handlePurchaseClick = () => setShowPurchaseModal(true);

  return (
    <>
      {/* One tray: coin, balance and the Buy button inside it. */}
      <div
        role="group"
        aria-label="Credits"
        className={`ui-credits ${isLowBalance ? 'ui-credits--low' : 'ui-credits--ok'}`}
      >
        {/* Stays gold when the balance is low: the tray's border, the number and the warning icon say that. */}
        <CreditCoin size={20} />
        <span className="ui-credits__amount">
          <span
            aria-label={loaded ? `${formatNumber(creditBalance)} credits left` : 'Credits loading'}
            className={`ui-credits__number ${isLowBalance ? 'ui-credits__number--low' : ''}`}
          >
            {loaded ? formatNumber(creditBalance) : '–'}
          </span>
          {isLowBalance && (
            <Icon name="AlertTriangle" size={14} color="var(--color-warning)" aria-label="Low balance" />
          )}
        </span>

        {/* Purchase Button: "+ Buy", just "+" on phones */}
        <button
          type="button"
          onClick={handlePurchaseClick}
          aria-label="Buy credits"
          className={`ui-credits__buy ${HEADER_FOCUS}`}
        >
          <Icon name="Plus" size={14} strokeWidth={2.8} />
          <span className="ui-credits__buy-label">Buy</span>
        </button>
      </div>

      {showPurchaseModal && (
        <BuyCreditsModal onClose={() => setShowPurchaseModal(false)} />
      )}
    </>
  );
};

export default CreditCounter;
