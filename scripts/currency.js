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

export function formatPriceInINR(amountInUsd) {
  const amountInInr = convertUsdToInr(amountInUsd);
  if (!Number.isFinite(amountInInr)) return '—';
  return inrFormatter.format(amountInInr);
}
