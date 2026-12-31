import { toast } from 'react-toastify';
import { DuozaToastIcon, DuozaToastMessage } from '../components/DuozaToast';

export function showPremiumToast(planName = 'Plus') {
  const isGold = String(planName).toLowerCase() === 'gold';
  const displayPlan = isGold ? 'Gold' : 'Plus';

  return toast.success(
    <DuozaToastMessage
      title={`You're now a Duoza ${displayPlan} member!`}
      description="Your premium experience starts now."
      badge={displayPlan}
    />,
    {
      icon: <DuozaToastIcon variant={isGold ? 'crown-gold' : 'crown-plus'} />,
      className: `Toastify__toast duoza-toast ${isGold ? 'duoza-toast--gold' : 'duoza-toast--success'}`,
      autoClose: 4200,
    }
  );
}

export function showDuozaToast({ type = 'info', title, description, autoClose = 4000 }) {
  const fn = toast[type] || toast.info;
  return fn(
    <DuozaToastMessage title={title} description={description} />,
    { autoClose }
  );
}
