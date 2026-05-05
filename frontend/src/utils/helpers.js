const CURRENCY_SYMBOLS = { USD: '$', GBP: '£', EUR: '€', PKR: '₨' };

export const formatCurrency = (amount, currency = 'USD') => {
  const symbol = CURRENCY_SYMBOLS[currency] || currency + ' ';
  const num = parseFloat(amount) || 0;
  return `${symbol}${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDate = (date) => {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
};

export const formatDateInput = (date) => {
  if (!date) return '';
  return new Date(date).toISOString().split('T')[0];
};

export const getStatusColor = (status) => {
  const colors = {
    pending: 'badge-warning',
    confirmed: 'badge-info',
    completed: 'badge-success',
    cancelled: 'badge-danger',
    draft: 'badge-gray',
    sent: 'badge-info',
    paid: 'badge-success',
    overdue: 'badge-danger',
  };
  return colors[status] || 'badge-gray';
};

export const getCategoryIcon = (category) => {
  const icons = {
    hotel: '🏨', transport: '🚗', food: '🍽️', miscellaneous: '📦',
    office: '🏢', marketing: '📣', insurance: '🛡️', tax: '💰', other: '📋',
  };
  return icons[category] || '📋';
};

export const EXPENSE_CATEGORIES = [
  { value: 'hotel', label: 'Hotel' },
  { value: 'transport', label: 'Transport' },
  { value: 'food', label: 'Food' },
  { value: 'miscellaneous', label: 'Miscellaneous' },
  { value: 'office', label: 'Office' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'tax', label: 'Tax' },
  { value: 'other', label: 'Other' },
];

export const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: '₨' },
];

export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
export const INVOICE_STATUSES = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];
