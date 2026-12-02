/**
 * Google Ads - Daily Cost Email + Weekly Keyword & Country Report
 *
 * Every day: emails how much the account spent today (with yesterday and
 * this month for comparison) and how each running campaign is doing.
 * Once a week, on WEEKLY_REPORT_DAY: also emails the last 7 days broken
 * down by campaign, keyword and country.
 * It only reads data - it never changes anything in your account.
 *
 * Setup:
 *   1. In Google Ads: Tools > Bulk actions > Scripts. Open your existing
 *      script (or "+" > New script) and replace ALL of its code with this.
 *   2. Put your email addresses in EMAILS below.
 *   3. Click Authorize if asked, then Run once to test.
 *   4. Save, with Frequency set to Daily at 11 PM. The weekly report is
 *      sent automatically on WEEKLY_REPORT_DAY - no second schedule needed.
 */

// ---------------- SETTINGS ----------------
const EMAILS = ['first@example.com', 'second@example.com'];
const WEEKLY_REPORT_DAY = 'Monday';   // day the weekly keyword & country report is sent
const MAX_KEYWORDS_PER_CAMPAIGN = 25; // weekly report: top keywords shown per campaign
const MAX_COUNTRIES = 25;             // weekly report: top countries shown
// ------------------------------------------

const METRICS = 'metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function main() {
  if (EMAILS.join(',').indexOf('@example.com') !== -1) {
    throw new Error('Put your email addresses in EMAILS at the top of the script.');
  }
  const weeklyDay = DAYS.find(d => d.toLowerCase() === WEEKLY_REPORT_DAY.trim().toLowerCase());
  if (!weeklyDay) {
    throw new Error('WEEKLY_REPORT_DAY must be a day name, e.g. Monday.');
  }

  const account = AdsApp.currentAccount();
  const ctx = { account: account, currency: account.getCurrencyCode(), tz: account.getTimeZone() };

  sendDailyEmail(ctx);
  if (DAYS[localDate(ctx.tz, 0).getUTCDay()] === weeklyDay) {
    sendWeeklyEmail(ctx);
  }
}

function sendDailyEmail(ctx) {
  const cur = ctx.currency;
  const day = formatDay(localDate(ctx.tz, 0), 'EEE, d MMM yyyy');
  const today = getTotals('TODAY');
  const yesterday = getTotals('YESTERDAY');
  const month = getTotals('THIS_MONTH');
  const campaigns = getCampaigns('TODAY');

  const text = [
    `Google Ads spend today (${day}): ${money(today.cost, cur)}`,
    `${num(today.impressions)} impressions, ${num(today.clicks)} clicks, ${conv(today.conversions)} conversions`,
    `Yesterday: ${money(yesterday.cost, cur)} | This month so far: ${money(month.cost, cur)}`,
    '',
    'Today by campaign:',
    ...campaigns.map(c => textLine(c.name, c, cur)),
  ];

  const html = page(ctx, day, 'Spent today', today, [
    section('Period', [
      statsRow('Today (so far)', today, cur),
      statsRow('Yesterday', yesterday, cur),
      statsRow('This month', month, cur),
    ]),
    section('Today by campaign', campaigns.map(c => statsRow(esc(c.name), c, cur)), 'No running campaigns.'),
  ], "Google Ads data can lag by a few hours, so today's total may still rise a little.");

  send(`Google Ads spend today: ${money(today.cost, cur)} (${day})`, text.join('\n'), html);
}

function sendWeeklyEmail(ctx) {
  const cur = ctx.currency;
  const range = formatDay(localDate(ctx.tz, 7), 'EEE d MMM') + ' - ' +
    formatDay(localDate(ctx.tz, 1), 'EEE d MMM yyyy');
  const week = getTotals('LAST_7_DAYS');
  const campaigns = getCampaigns('LAST_7_DAYS');
  const keywordGroups = getKeywords('LAST_7_DAYS');
  const countries = getCountries('LAST_7_DAYS');

  const text = [
    `Google Ads weekly report (${range})`,
    `Spent ${money(week.cost, cur)} | ${num(week.impressions)} impressions | ` +
      `${num(week.clicks)} clicks | ${conv(week.conversions)} conversions`,
    '', 'Campaigns:', ...campaigns.map(c => textLine(c.name, c, cur)),
    '', 'Keywords:',
  ];
  keywordGroups.forEach(g => {
    text.push(g.name);
    g.keywords.slice(0, MAX_KEYWORDS_PER_CAMPAIGN)
      .forEach(k => text.push('  ' + textLine(keywordText(k), k, cur)));
  });
  text.push('', 'Countries:', ...countries.slice(0, MAX_COUNTRIES).map(c => textLine(c.name, c, cur)));

  const keywordRows = [];
  if (keywordGroups.length) {
    keywordRows.push(noteRow('Match type: [exact] &nbsp; "phrase" &nbsp; broad', 'font-size:12px;'));
  }
  keywordGroups.forEach(g => {
    keywordRows.push(groupRow(esc(g.name)));
    keywordRows.push(...topRows(g.keywords, MAX_KEYWORDS_PER_CAMPAIGN,
      k => statsRow(esc(keywordText(k)), k, cur), ['keyword', 'keywords']));
  });

  const html = page(ctx, `Last 7 days: ${range}`, 'Spent in the last 7 days', week, [
    section('Campaigns', campaigns.map(c => statsRow(esc(c.name), c, cur)), 'No running campaigns.'),
    section('Keywords', keywordRows, 'No keywords had impressions in the last 7 days.'),
    section('Countries', topRows(countries, MAX_COUNTRIES,
      c => statsRow(esc(c.name), c, cur), ['country', 'countries']), 'No country data for the last 7 days.'),
  ], 'Covers the last 7 full days (today not included). Only keywords and countries with impressions are listed.');

  send(`Google Ads weekly report: ${money(week.cost, cur)} spent (${range})`, text.join('\n'), html);
}

// ---------------- Data from Google Ads ----------------

// Account totals for a date range such as TODAY, YESTERDAY, THIS_MONTH or LAST_7_DAYS.
function getTotals(dateRange) {
  const total = emptyStats({});
  const rows = AdsApp.search(`SELECT ${METRICS} FROM customer WHERE segments.date DURING ${dateRange}`);
  while (rows.hasNext()) {
    addMetrics(total, rows.next().metrics);
  }
  return total;
}

// Every running campaign (even with no activity yet), plus any other campaign
// that showed ads in the date range. Biggest spender first.
function getCampaigns(dateRange) {
  const byId = {};
  const running = AdsApp.search(
    "SELECT campaign.id, campaign.name FROM campaign " +
    "WHERE campaign.status = 'ENABLED' AND campaign.serving_status != 'ENDED'");
  while (running.hasNext()) {
    const c = running.next().campaign;
    byId[c.id] = emptyStats({ name: c.name });
  }
  const rows = AdsApp.search(
    `SELECT campaign.id, campaign.name, ${METRICS} FROM campaign ` +
    `WHERE segments.date DURING ${dateRange} AND metrics.impressions > 0`);
  while (rows.hasNext()) {
    const row = rows.next();
    const id = row.campaign.id;
    addMetrics(byId[id] || (byId[id] = emptyStats({ name: row.campaign.name })), row.metrics);
  }
  return values(byId).sort(byCost);
}

// Keywords that got impressions, grouped by campaign. Biggest spenders first.
function getKeywords(dateRange) {
  const groups = {};
  const rows = AdsApp.search(
    'SELECT campaign.id, campaign.name, ad_group_criterion.keyword.text, ' +
    `ad_group_criterion.keyword.match_type, ${METRICS} FROM keyword_view ` +
    `WHERE segments.date DURING ${dateRange} AND metrics.impressions > 0`);
  while (rows.hasNext()) {
    const row = rows.next();
    const kw = row.adGroupCriterion.keyword;
    const g = groups[row.campaign.id] ||
      (groups[row.campaign.id] = emptyStats({ name: row.campaign.name, byKeyword: {} }));
    // The same keyword in several ad groups of a campaign is shown as one line.
    const key = kw.matchType + ' ' + kw.text;
    const k = g.byKeyword[key] || (g.byKeyword[key] = emptyStats({ text: kw.text, matchType: kw.matchType }));
    addMetrics(k, row.metrics);
    addMetrics(g, row.metrics);
  }
  return values(groups).sort(byCost)
    .map(g => ({ name: g.name, keywords: values(g.byKeyword).sort(byCost) }));
}

// Countries where the people who saw your ads were. Biggest spenders first.
function getCountries(dateRange) {
  const byId = {};
  const rows = AdsApp.search(
    `SELECT user_location_view.country_criterion_id, ${METRICS} FROM user_location_view ` +
    `WHERE segments.date DURING ${dateRange} AND metrics.impressions > 0`);
  while (rows.hasNext()) {
    const row = rows.next();
    const id = String((row.userLocationView || {}).countryCriterionId || 0);
    addMetrics(byId[id] || (byId[id] = emptyStats({ id: id })), row.metrics);
  }
  const names = countryNames(Object.keys(byId).filter(id => /^[1-9]\d*$/.test(id)));
  return values(byId).map(c => {
    c.name = names[c.id] || (c.id === '0' ? 'Unknown' : `Location ${c.id}`);
    return c;
  }).sort(byCost);
}

// Turns country IDs (e.g. 2840) into names (e.g. United States).
function countryNames(ids) {
  const names = {};
  if (!ids.length) return names;
  try {
    const rows = AdsApp.search(
      'SELECT geo_target_constant.id, geo_target_constant.name FROM geo_target_constant ' +
      `WHERE geo_target_constant.id IN (${ids.join(', ')})`);
    while (rows.hasNext()) {
      const g = rows.next().geoTargetConstant;
      names[String(g.id)] = g.name;
    }
  } catch (e) {
    Logger.log('Could not look up country names: ' + e);
  }
  return names;
}

// Cost comes back in micros (1,000,000 = 1 unit of currency); zero values may be missing.
function addMetrics(target, m) {
  m = m || {};
  target.cost += Number(m.costMicros || 0) / 1e6;
  target.impressions += Number(m.impressions || 0);
  target.clicks += Number(m.clicks || 0);
  target.conversions += Number(m.conversions || 0);
  return target;
}

function emptyStats(extra) {
  return Object.assign({ cost: 0, impressions: 0, clicks: 0, conversions: 0 }, extra);
}

function byCost(a, b) {
  return b.cost - a.cost || b.clicks - a.clicks || b.impressions - a.impressions;
}

function values(obj) {
  return Object.keys(obj).map(k => obj[k]);
}

// Noon (UTC) on the account's local date `daysAgo` days ago - safe for date maths across DST changes.
function localDate(tz, daysAgo) {
  const d = new Date(Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd') + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d;
}

function formatDay(d, pattern) {
  return Utilities.formatDate(d, 'UTC', pattern);
}

// ---------------- Email ----------------

function send(subject, text, html) {
  MailApp.sendEmail({
    to: EMAILS.join(','),
    subject: subject,
    body: text,
    htmlBody: html,
    name: 'Google Ads Reports',
  });
  Logger.log(`Sent "${subject}" to ${EMAILS.join(', ')}`);
}

const TD = 'padding:6px 8px;border-bottom:1px solid #eee;';
const TH = 'padding:6px 8px;border-bottom:2px solid #ddd;color:#666;font-size:12px;font-weight:normal;';
const NUM = 'text-align:right;white-space:nowrap;';

// Header line and big number, then all sections in one table so the columns line up.
function page(ctx, subtitle, bigLabel, totals, sections, footnote) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;color:#222;max-width:600px;">
  <p style="margin:0;color:#666;font-size:13px;">${esc(ctx.account.getName())} &middot; ${ctx.account.getCustomerId()} &middot; ${subtitle}</p>
  <p style="margin:14px 0 0;font-size:14px;color:#444;">${bigLabel}</p>
  <p style="margin:0;font-size:34px;font-weight:bold;">${money(totals.cost, ctx.currency)}</p>
  <p style="margin:2px 0 20px;font-size:14px;color:#444;">${num(totals.impressions)} impressions &middot; ${num(totals.clicks)} clicks &middot; ${conv(totals.conversions)} conversions</p>
  <table style="border-collapse:collapse;width:100%;font-size:14px;margin:0 0 20px;">
    ${sections.join('<tr><td colspan="5" style="padding:0;height:22px;"></td></tr>')}
  </table>
  <p style="margin:0;color:#888;font-size:12px;">${footnote}</p>
</div>`;
}

function section(title, rows, emptyNote) {
  const head = `<tr><th style="${TH}text-align:left;">${title}</th>` +
    ['Cost', 'Impr.', 'Clicks', 'Conv.'].map(h => `<th style="${TH}${NUM}">${h}</th>`).join('') + '</tr>';
  return head + (rows.length ? rows.join('') : noteRow(emptyNote));
}

function statsRow(labelHtml, t, currency) {
  return `<tr><td style="${TD}">${labelHtml}</td>` +
    [money(t.cost, currency), num(t.impressions), num(t.clicks), conv(t.conversions)]
      .map(v => `<td style="${TD}${NUM}">${v}</td>`).join('') + '</tr>';
}

function groupRow(html) {
  return `<tr><td colspan="5" style="${TD}padding-top:14px;font-weight:bold;">${html}</td></tr>`;
}

function noteRow(html, extraStyle) {
  return `<tr><td colspan="5" style="${TD}color:#888;${extraStyle || ''}">${html}</td></tr>`;
}

// The first `max` rows, plus a "+ N more" line when some are left out.
function topRows(items, max, toRow, nouns) {
  const rows = items.slice(0, max).map(toRow);
  const more = items.length - max;
  if (more > 0) rows.push(noteRow(`+ ${more} more ${more === 1 ? nouns[0] : nouns[1]}`));
  return rows;
}

function textLine(label, t, currency) {
  return `- ${label}: ${money(t.cost, currency)}, ${num(t.clicks)} clicks, ${conv(t.conversions)} conv.`;
}

// Google Ads notation: [exact], "phrase", broad.
function keywordText(k) {
  if (k.matchType === 'EXACT') return `[${k.text}]`;
  if (k.matchType === 'PHRASE') return `"${k.text}"`;
  return k.text;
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
