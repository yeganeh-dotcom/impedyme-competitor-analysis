/**
 * Google Ads - Daily Cost Email
 *
 * Emails you how much your Google Ads account has spent today, plus
 * yesterday and this month for comparison, and a per-campaign breakdown.
 * It only reads data - it never changes anything in your account.
 *
 * Setup:
 *   1. In Google Ads: Tools > Bulk actions > Scripts > "+" > New script.
 *   2. Delete the sample code, paste this whole file, and put your email
 *      address in EMAIL_TO below.
 *   3. Click Authorize (allow it to send email as you), then Run once to test.
 *   4. Save, then set Frequency to Daily at a late hour (e.g. 11 PM) so the
 *      email covers (almost) the whole day.
 */

// ---------------- SETTINGS ----------------
const EMAIL_TO = 'you@example.com'; // more than one person? 'a@company.com, b@company.com'
// ------------------------------------------

function main() {
  if (EMAIL_TO.indexOf('@example.com') !== -1) {
    throw new Error('Put your email address in EMAIL_TO at the top of the script.');
  }

  const account = AdsApp.currentAccount();
  const currency = account.getCurrencyCode();
  const day = Utilities.formatDate(new Date(), account.getTimeZone(), 'EEE, d MMM yyyy');

  const today = getTotals('TODAY');
  const yesterday = getTotals('YESTERDAY');
  const month = getTotals('THIS_MONTH');
  const campaigns = getCampaigns('TODAY');

  const subject = `Google Ads spend today: ${money(today.cost, currency)} (${day})`;

  const text = [
    `Google Ads spend today (${day}): ${money(today.cost, currency)}`,
    `${num(today.clicks)} clicks, ${num(today.impressions)} impressions, ${conv(today.conversions)} conversions`,
    `Yesterday: ${money(yesterday.cost, currency)} | This month so far: ${money(month.cost, currency)}`,
    '',
    'Today by campaign:',
    ...(campaigns.length
      ? campaigns.map(c => `- ${c.name}: ${money(c.cost, currency)}`)
      : ['(no spend yet today)']),
  ].join('\n');

  MailApp.sendEmail({
    to: EMAIL_TO,
    subject: subject,
    body: text,
    htmlBody: buildHtml(account, day, currency, today, yesterday, month, campaigns),
    name: 'Google Ads Daily Cost',
  });
  Logger.log(`Email sent to ${EMAIL_TO}: ${subject}`);
}

// Account totals for a date range such as TODAY, YESTERDAY or THIS_MONTH.
function getTotals(dateRange) {
  const rows = AdsApp.search(
    'SELECT metrics.cost_micros, metrics.clicks, metrics.impressions, metrics.conversions ' +
    `FROM customer WHERE segments.date DURING ${dateRange}`);
  const total = { cost: 0, clicks: 0, impressions: 0, conversions: 0 };
  while (rows.hasNext()) {
    addMetrics(total, rows.next().metrics);
  }
  return total;
}

// Campaigns that spent money in the date range, biggest spender first.
function getCampaigns(dateRange) {
  const rows = AdsApp.search(
    'SELECT campaign.name, metrics.cost_micros, metrics.clicks, metrics.impressions, metrics.conversions ' +
    `FROM campaign WHERE segments.date DURING ${dateRange} AND metrics.cost_micros > 0 ` +
    'ORDER BY metrics.cost_micros DESC');
  const list = [];
  while (rows.hasNext()) {
    const row = rows.next();
    list.push(addMetrics(
      { name: row.campaign.name, cost: 0, clicks: 0, impressions: 0, conversions: 0 },
      row.metrics));
  }
  return list;
}

// Cost comes back in micros (1,000,000 = 1 unit of currency); zero values may be missing.
function addMetrics(target, m) {
  m = m || {};
  target.cost += Number(m.costMicros || 0) / 1e6;
  target.clicks += Number(m.clicks || 0);
  target.impressions += Number(m.impressions || 0);
  target.conversions += Number(m.conversions || 0);
  return target;
}

function buildHtml(account, day, currency, today, yesterday, month, campaigns) {
  const td = 'padding:6px 10px;border-bottom:1px solid #eee;';
  const th = 'padding:6px 10px;border-bottom:2px solid #ddd;color:#666;font-size:12px;font-weight:normal;';
  const left = 'text-align:left;';
  const right = 'text-align:right;white-space:nowrap;';

  const row = (label, t) =>
    `<tr><td style="${td}${left}">${esc(label)}</td>` +
    `<td style="${td}${right}">${money(t.cost, currency)}</td>` +
    `<td style="${td}${right}">${num(t.clicks)}</td>` +
    `<td style="${td}${right}">${conv(t.conversions)}</td></tr>`;

  const header = label =>
    `<tr><th style="${th}${left}">${label}</th><th style="${th}${right}">Cost</th>` +
    `<th style="${th}${right}">Clicks</th><th style="${th}${right}">Conv.</th></tr>`;

  const campaignRows = campaigns.length
    ? campaigns.map(c => row(c.name, c)).join('')
    : `<tr><td colspan="4" style="${td}color:#888;">No spend yet today.</td></tr>`;

  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#222;max-width:560px;">
  <p style="margin:0;color:#666;font-size:13px;">${esc(account.getName())} &middot; ${account.getCustomerId()} &middot; ${day}</p>
  <p style="margin:14px 0 0;font-size:14px;color:#444;">Spent today</p>
  <p style="margin:0;font-size:34px;font-weight:bold;">${money(today.cost, currency)}</p>
  <p style="margin:2px 0 20px;font-size:14px;color:#444;">${num(today.clicks)} clicks &middot; ${num(today.impressions)} impressions &middot; ${conv(today.conversions)} conversions</p>
  <table style="border-collapse:collapse;width:100%;font-size:14px;margin:0 0 20px;">
    ${header('Period')}
    ${row('Today (so far)', today)}${row('Yesterday', yesterday)}${row('This month', month)}
    <tr><td colspan="4" style="padding:0;height:20px;"></td></tr>
    ${header('Today by campaign')}
    ${campaignRows}
  </table>
  <p style="margin:0;color:#888;font-size:12px;">Google Ads data can lag by a few hours, so today's total may still rise a little.</p>
</div>`;
}

function money(n, currency) {
  const symbol = { USD: '$', EUR: '€', GBP: '£' }[currency];
  return symbol ? symbol + num(n, 2) : `${num(n, 2)} ${currency}`;
}

function num(n, decimals) {
  const parts = Number(n).toFixed(decimals || 0).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

// Conversions can be fractional (e.g. with data-driven attribution): 3, 2.5, 1.37
function conv(n) {
  return num(n, 2).replace(/\.?0+$/, '');
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
