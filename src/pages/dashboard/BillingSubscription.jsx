import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, CheckCircle2, Check, X, AlertCircle, Sparkles } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

const PLAN_FEATURES_MAP = {
  FREE: [
    { text: '1 Farm location', included: true },
    { text: 'Up to 2 active bird batches', included: true },
    { text: 'Owner account only (no workers)', included: true },
    { text: 'Daily records, egg tracking & vaccines', included: true },
    { text: 'Smart Farm AI Assistant', included: true },
    { text: 'Feed & inventory management', included: false },
    { text: 'Financial ledger & expense tracking', included: false },
    { text: 'Analytics & exportable reports', included: false },
  ],
  STARTER: [
    { text: '1 Farm location', included: true },
    { text: 'Up to 5 active bird batches', included: true },
    { text: 'Up to 2 farm worker accounts', included: true },
    { text: 'Daily records, egg tracking & vaccines', included: true },
    { text: 'Smart Farm AI Assistant', included: true },
    { text: 'Feed & inventory management', included: true },
    { text: 'Financial ledger & expense tracking', included: true },
    { text: 'Basic summary reports', included: true },
  ],
  PROFESSIONAL: [
    { text: 'Up to 3 farm locations', included: true },
    { text: 'Up to 15 active bird batches', included: true },
    { text: 'Up to 10 farm worker accounts', included: true },
    { text: 'All daily operations & AI Assistant', included: true },
    { text: 'Feed & inventory management', included: true },
    { text: 'Financial ledger & expense tracking', included: true },
    { text: 'Full P&L, FCR & CSV/PDF exports', included: true },
    { text: 'Priority support', included: true },
  ],
  ENTERPRISE: [
    { text: 'Unlimited farm locations', included: true },
    { text: 'Unlimited active bird batches', included: true },
    { text: 'Unlimited farm worker accounts', included: true },
    { text: 'All daily operations & AI Assistant', included: true },
    { text: 'Multi-farm feed & inventory control', included: true },
    { text: 'Consolidated financial ledger', included: true },
    { text: 'Full analytics & custom exports', included: true },
    { text: 'Dedicated account support', included: true },
  ],
};

export default function BillingSubscription() {
  const [plans, setPlans] = useState([]);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [statusBanner, setStatusBanner] = useState({ type: '', text: '' });
  const [processingPlan, setProcessingPlan] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const { subscription, setSubscription } = useAuth();

  useEffect(() => {
    api.get('/billing/plans').then((res) => setPlans(res.data || []));

    const ref = searchParams.get('reference') || searchParams.get('trxref');
    if (ref) {
      api
        .get(`/billing/verify/${ref}`)
        .then((res) => {
          if (setSubscription && res.data.subscription) {
            setSubscription(res.data.subscription);
          }
          setStatusBanner({
            type: 'success',
            text: 'Payment verified! Your PoultryPro subscription is now active.',
          });
          setSearchParams({});
        })
        .catch(() =>
          setStatusBanner({
            type: 'error',
            text: 'Payment verification pending or failed. Please refresh or contact support if debited.',
          })
        );
    }
  }, []);

  const handleUpgrade = async (planCode) => {
    try {
      setProcessingPlan(planCode);
      setStatusBanner({ type: '', text: '' });
      const { data } = await api.post('/billing/initialize', {
        planCode,
        billingCycle,
      });
      if (data?.authorizationUrl) {
        window.location.href = data.authorizationUrl;
      } else {
        setStatusBanner({
          type: 'error',
          text: 'Unable to initialize Paystack checkout. Please try again.',
        });
      }
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err.response?.data?.message || 'Paystack initialization failed. Check PAYSTACK_SECRET_KEY.',
      });
    } finally {
      setProcessingPlan('');
    }
  };

  // Build feature bullets dynamically from DB limits if present, with clean fallback
  const getFeaturesForPlan = (plan) => {
    if (PLAN_FEATURES_MAP[plan.code]) {
      return PLAN_FEATURES_MAP[plan.code];
    }
    return [
      {
        text: plan.maxFarms === -1 ? 'Unlimited farms' : `Up to ${plan.maxFarms || 1} farm(s)`,
        included: true,
      },
      {
        text: plan.maxBatches === -1 ? 'Unlimited batches' : `Up to ${plan.maxBatches || 2} active batches`,
        included: true,
      },
      {
        text: plan.maxWorkers === -1 ? 'Unlimited workers' : `Up to ${plan.maxWorkers || 0} worker(s)`,
        included: true,
      },
      { text: 'Feed & inventory management', included: Boolean(plan.hasFeedInventory) },
      { text: 'Financial ledger & expenses', included: Boolean(plan.hasFinancialTracking) },
      { text: 'Analytics & exportable reports', included: Boolean(plan.hasAnalyticsReports) },
    ];
  };

  const currentPlanCode = subscription?.planCode || 'FREE';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark">Subscription & Paystack Billing</h1>
          <p className="text-sm text-gray-500">
            Current Active Plan:{' '}
            <strong className="rounded-full bg-brand-light px-2.5 py-0.5 text-brand-primary">
              {currentPlanCode}
            </strong>
          </p>
        </div>

        {/* Monthly / Yearly Toggle */}
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              billingCycle === 'monthly'
                ? 'bg-brand-primary text-white'
                : 'text-gray-600 hover:text-brand-dark'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              billingCycle === 'yearly'
                ? 'bg-brand-primary text-white'
                : 'text-gray-600 hover:text-brand-dark'
            }`}
          >
            Yearly (Save ~17%)
          </button>
        </div>
      </div>

      {statusBanner.text && (
        <div
          className={`flex items-center gap-2 rounded-xl p-4 text-sm font-semibold ${
            statusBanner.type === 'success'
              ? 'bg-brand-light text-brand-dark'
              : 'bg-red-50 text-red-700'
          }`}
        >
          {statusBanner.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-primary" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((p) => {
          const isCurrent = currentPlanCode === p.code;
          const isPopular = p.code === 'PROFESSIONAL';
          const price =
            billingCycle === 'yearly'
              ? p.yearlyPriceNGN || p.monthlyPriceNGN * 10
              : p.monthlyPriceNGN;
          const features = getFeaturesForPlan(p);

          return (
            <div
              key={p._id}
              className={`relative flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition ${
                isCurrent
                  ? 'border-2 border-brand-primary ring-2 ring-brand-primary/10'
                  : isPopular
                  ? 'border-brand-primary/50'
                  : 'border-gray-200'
              }`}
            >
              {isPopular && !isCurrent && (
                <span className="absolute -top-3 right-4 inline-flex items-center gap-1 rounded-full bg-brand-dark px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <Sparkles className="h-3 w-3 text-amber-400" /> Most Popular
                </span>
              )}

              {isCurrent && (
                <span className="absolute -top-3 right-4 rounded-full bg-brand-primary px-2.5 py-0.5 text-[10px] font-bold text-white">
                  Active Plan
                </span>
              )}

              <div>
                <h3 className="text-lg font-extrabold text-brand-dark">{p.name}</h3>
                <p className="mt-2 text-2xl font-extrabold text-gray-900">
                  ₦{Number(price || 0).toLocaleString()}
                  <span className="text-xs font-normal text-gray-500">
                    /{billingCycle === 'yearly' ? 'yr' : 'mo'}
                  </span>
                </p>
                <p className="mt-2 text-xs text-gray-500">{p.description}</p>

                {/* Feature Checklist */}
                <ul className="mt-4 space-y-2 border-t border-gray-100 pt-4">
                  {features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs">
                      {feat.included ? (
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-primary" />
                      ) : (
                        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-300" />
                      )}
                      <span className={feat.included ? 'text-gray-700' : 'text-gray-400 line-through'}>
                        {feat.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                disabled={p.code === 'FREE' || isCurrent || processingPlan === p.code}
                onClick={() => handleUpgrade(p.code)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary py-2.5 text-xs font-bold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
              >
                <CreditCard className="h-4 w-4" />
                {processingPlan === p.code
                  ? 'Redirecting to Paystack...'
                  : isCurrent
                  ? 'Current Plan'
                  : p.code === 'FREE'
                  ? 'Default Tier'
                  : 'Pay with Paystack'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
