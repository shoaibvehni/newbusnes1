const { query } = require('../config/database');

const SUPPORTED_CURRENCIES = ['USD', 'GBP', 'EUR', 'PKR'];

const FALLBACK_RATES = {
  USD: { GBP: 0.79, EUR: 0.92, PKR: 278.50, USD: 1 },
  GBP: { USD: 1.2658, EUR: 1.1646, PKR: 352.53, GBP: 1 },
  EUR: { USD: 1.087, GBP: 0.8587, PKR: 302.72, EUR: 1 },
  PKR: { USD: 0.00359, GBP: 0.002837, EUR: 0.003303, PKR: 1 },
};

exports.getRates = async (req, res) => {
  try {
    const { base = 'USD' } = req.query;

    if (!SUPPORTED_CURRENCIES.includes(base.toUpperCase())) {
      return res.status(400).json({ error: `Unsupported currency. Supported: ${SUPPORTED_CURRENCIES.join(', ')}` });
    }

    try {
      const result = await query(
        `SELECT target_currency, rate, fetched_at FROM currency_rates
         WHERE base_currency = $1
         ORDER BY fetched_at DESC
         LIMIT ${SUPPORTED_CURRENCIES.length - 1}`,
        [base.toUpperCase()]
      );

      if (result.rows.length > 0) {
        const rates = { [base.toUpperCase()]: 1 };
        result.rows.forEach((r) => {
          rates[r.target_currency] = parseFloat(r.rate);
        });
        return res.json({ base: base.toUpperCase(), rates, lastUpdated: result.rows[0].fetched_at });
      }
    } catch (dbErr) {
      // Database unavailable, use fallback
    }

    res.json({
      base: base.toUpperCase(),
      rates: FALLBACK_RATES[base.toUpperCase()] || FALLBACK_RATES.USD,
      lastUpdated: new Date().toISOString(),
      source: 'fallback',
    });
  } catch (err) {
    console.error('Get rates error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.convert = async (req, res) => {
  try {
    const { amount, from, to } = req.query;

    if (!amount || !from || !to) {
      return res.status(400).json({ error: 'amount, from, and to parameters are required' });
    }

    const fromUpper = from.toUpperCase();
    const toUpper = to.toUpperCase();

    if (!SUPPORTED_CURRENCIES.includes(fromUpper) || !SUPPORTED_CURRENCIES.includes(toUpper)) {
      return res.status(400).json({ error: `Unsupported currency. Supported: ${SUPPORTED_CURRENCIES.join(', ')}` });
    }

    if (fromUpper === toUpper) {
      return res.json({ amount: parseFloat(amount), from: fromUpper, to: toUpper, convertedAmount: parseFloat(amount), rate: 1 });
    }

    let rate;
    try {
      const result = await query(
        'SELECT rate FROM currency_rates WHERE base_currency = $1 AND target_currency = $2 ORDER BY fetched_at DESC LIMIT 1',
        [fromUpper, toUpper]
      );
      if (result.rows.length > 0) {
        rate = parseFloat(result.rows[0].rate);
      }
    } catch (dbErr) {
      // Database unavailable, use fallback
    }

    if (!rate) {
      rate = FALLBACK_RATES[fromUpper]?.[toUpper] || 1;
    }

    const convertedAmount = parseFloat(amount) * rate;

    res.json({
      amount: parseFloat(amount),
      from: fromUpper,
      to: toUpper,
      convertedAmount: parseFloat(convertedAmount.toFixed(2)),
      rate,
    });
  } catch (err) {
    console.error('Convert error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.refreshRates = async (req, res) => {
  try {
    const apiKey = process.env.EXCHANGE_RATE_API_KEY;
    const apiUrl = process.env.EXCHANGE_RATE_API_URL;

    if (!apiKey || apiKey === 'your-exchange-rate-api-key') {
      for (const base of SUPPORTED_CURRENCIES) {
        for (const target of SUPPORTED_CURRENCIES) {
          if (base !== target) {
            await query(
              `INSERT INTO currency_rates (base_currency, target_currency, rate)
               VALUES ($1, $2, $3)`,
              [base, target, FALLBACK_RATES[base][target]]
            );
          }
        }
      }
      return res.json({ message: 'Rates refreshed with fallback data', source: 'fallback' });
    }

    for (const base of SUPPORTED_CURRENCIES) {
      try {
        const response = await fetch(`${apiUrl}/${apiKey}/latest/${base}`);
        const data = await response.json();

        if (data.result === 'success') {
          for (const target of SUPPORTED_CURRENCIES) {
            if (base !== target && data.conversion_rates[target]) {
              await query(
                `INSERT INTO currency_rates (base_currency, target_currency, rate)
                 VALUES ($1, $2, $3)`,
                [base, target, data.conversion_rates[target]]
              );
            }
          }
        }
      } catch (fetchErr) {
        console.error(`Failed to fetch rates for ${base}:`, fetchErr.message);
      }
    }

    res.json({ message: 'Rates refreshed from API', source: 'api' });
  } catch (err) {
    console.error('Refresh rates error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getSupportedCurrencies = async (req, res) => {
  res.json({
    currencies: SUPPORTED_CURRENCIES.map((c) => ({
      code: c,
      name: { USD: 'US Dollar', GBP: 'British Pound', EUR: 'Euro', PKR: 'Pakistani Rupee' }[c],
      symbol: { USD: '$', GBP: '£', EUR: '€', PKR: '₨' }[c],
    })),
  });
};
