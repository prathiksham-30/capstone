export const USD_TO_INR_RATE = 85;

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function convertUsdToInr(amountInUsd) {
  const amount = Number(amountInUsd);
  if (!Number.isFinite(amount)) return NaN;
  return amount * USD_TO_INR_RATE;
}

export function formatAmountInINR(amountInINR) {
  const amount = Number(amountInINR);
  if (!Number.isFinite(amount)) return '—';
  return inrFormatter.format(amount);
}

export function formatPriceInINR(amountInUsd) {
  return formatAmountInINR(convertUsdToInr(amountInUsd));
}
