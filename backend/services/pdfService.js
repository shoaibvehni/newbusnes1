const CURRENCY_SYMBOLS = { USD: '$', GBP: '£', EUR: '€', PKR: '₨' };

const escapeHtml = (str) => {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const formatCurrency = (amount, currency) => {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  return `${symbol}${parseFloat(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const generateInvoiceHtml = (invoice) => {
  const itemRows = (invoice.items || []).map((item) => `
    <tr>
      <td style="padding:10px;border-bottom:1px solid #e5e7eb;">${escapeHtml(item.description)}</td>
      <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:center;">${escapeHtml(item.quantity)}</td>
      <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(item.unit_price, invoice.currency)}</td>
      <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(item.total, invoice.currency)}</td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1f2937; margin: 0; padding: 40px; }
    .invoice-header { display: flex; justify-content: space-between; margin-bottom: 40px; }
    .company-info h1 { font-size: 28px; color: #1e40af; margin: 0; }
    .invoice-badge { background: #1e40af; color: white; padding: 8px 24px; border-radius: 8px; font-size: 24px; font-weight: bold; height: fit-content; }
    .info-grid { display: flex; justify-content: space-between; margin-bottom: 30px; }
    .info-box { flex: 1; }
    .info-box h3 { color: #6b7280; font-size: 12px; text-transform: uppercase; margin-bottom: 8px; }
    .info-box p { margin: 4px 0; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
    th { background: #f3f4f6; padding: 12px 10px; text-align: left; font-size: 12px; text-transform: uppercase; color: #6b7280; }
    .totals { margin-top: 20px; text-align: right; }
    .totals .row { display: flex; justify-content: flex-end; padding: 6px 0; }
    .totals .label { width: 160px; color: #6b7280; }
    .totals .value { width: 120px; font-weight: 600; }
    .totals .grand-total { font-size: 20px; color: #1e40af; border-top: 2px solid #1e40af; padding-top: 10px; margin-top: 10px; }
    .footer { margin-top: 60px; text-align: center; color: #9ca3af; font-size: 12px; border-top: 1px solid #e5e7eb; padding-top: 20px; }
    .status-badge { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600; text-transform: uppercase; }
    .status-paid { background: #d1fae5; color: #065f46; }
    .status-sent { background: #dbeafe; color: #1e40af; }
    .status-draft { background: #f3f4f6; color: #6b7280; }
    .status-overdue { background: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <div class="invoice-header">
    <div class="company-info">
      <h1>${escapeHtml(invoice.company_name || 'Travel Agency')}</h1>
      <p>${escapeHtml(invoice.user_email || '')}</p>
    </div>
    <div class="invoice-badge">INVOICE</div>
  </div>

  <div class="info-grid">
    <div class="info-box">
      <h3>Bill To</h3>
      <p><strong>${escapeHtml(invoice.client_name)}</strong></p>
      <p>${escapeHtml(invoice.client_email || '')}</p>
      <p>${escapeHtml(invoice.client_address || '')}</p>
      <p>${escapeHtml([invoice.client_city, invoice.client_country].filter(Boolean).join(', '))}</p>
    </div>
    <div class="info-box" style="text-align:right;">
      <h3>Invoice Details</h3>
      <p><strong>${escapeHtml(invoice.invoice_number)}</strong></p>
      <p>Issue Date: ${new Date(invoice.issue_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
      <p>Due Date: ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A'}</p>
      <p>Status: <span class="status-badge status-${escapeHtml(invoice.status)}">${escapeHtml(invoice.status)}</span></p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows || '<tr><td colspan="4" style="padding:20px;text-align:center;color:#9ca3af;">No items</td></tr>'}
    </tbody>
  </table>

  <div class="totals">
    <div class="row"><span class="label">Subtotal</span><span class="value">${formatCurrency(invoice.subtotal, invoice.currency)}</span></div>
    <div class="row"><span class="label">Tax (${invoice.tax_rate || 0}%)</span><span class="value">${formatCurrency(invoice.tax_amount || 0, invoice.currency)}</span></div>
    <div class="row grand-total"><span class="label">Total</span><span class="value">${formatCurrency(invoice.total, invoice.currency)}</span></div>
  </div>

  ${invoice.notes ? `<div style="margin-top:40px;"><h3 style="color:#6b7280;font-size:12px;text-transform:uppercase;">Notes</h3><p style="font-size:14px;color:#4b5563;">${escapeHtml(invoice.notes)}</p></div>` : ''}

  <div class="footer">
    <p>Thank you for your business!</p>
    <p>${escapeHtml(invoice.company_name || 'Travel Agency')} | Generated on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
  </div>
</body>
</html>`;
};

const generateInvoicePdf = async (invoice) => {
  const html = generateInvoiceHtml(invoice);

  try {
    const puppeteer = require('puppeteer');
    const browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' },
    });
    await browser.close();
    return pdfBuffer;
  } catch (err) {
    console.error('Puppeteer not available, PDF generation failed:', err.message);
    throw new Error('PDF generation is not available');
  }
};

module.exports = { generateInvoicePdf, generateInvoiceHtml };
