import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { calculateTicketPrice } from './lib/calculator.js';
import { validateInput } from './lib/validate.js';
import { readHistory, appendHistory, clearHistory } from './lib/storage.js';
import { sendHtml, sendJson, sendCss, parseQuery, readBody } from './lib/http-utils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;

const FOOTER_TEXT = 'Tamiris Kashay &middot; Student ID: 255870 &middot; Variant 5 (Event Ticketing)';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderLayout(title, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header>
    <div class="header-inner">
      <h1>Event Ticketing Calculator</h1>
      <nav>
        <a href="/">Calculator</a>
        <a href="/about">About</a>
      </nav>
    </div>
  </header>
  <main>
    ${bodyContent}
  </main>
  <footer>
    ${FOOTER_TEXT}
  </footer>
</body>
</html>`;
}

function renderFormPage(values = {}, errors = {}) {
  const errorList = Object.values(errors);
  const errorBanner = errorList.length > 0
    ? `<div class="error-box">
        <strong>Please fix the following errors:</strong>
        <ul>${errorList.map((msg) => `<li>${escapeHtml(msg)}</li>`).join('')}</ul>
       </div>`
    : '';

  const selectedType = values.buyerType || 'regular';

  const body = `
    <section class="card">
      <h2>Calculate Ticket Price</h2>
      <p class="subtitle">
        Discounts: Student (&minus;20%), Senior (&minus;30%), Early Bird &ge; 30 days (&minus;15%), Group 10+ (&minus;10%). Plus 5% service fee.
      </p>
      ${errorBanner}
      <form action="/calculate" method="POST">
        <div class="form-group">
          <label for="basePrice">Base Ticket Price (KZT)</label>
          <input type="number" id="basePrice" name="basePrice" min="1" max="10000000" step="0.01" required value="${escapeHtml(values.basePrice)}">
          ${errors.basePrice ? `<div class="field-error">${escapeHtml(errors.basePrice)}</div>` : ''}
        </div>

        <div class="form-group">
          <label for="quantity">Number of Tickets</label>
          <input type="number" id="quantity" name="quantity" min="1" max="500" step="1" required value="${escapeHtml(values.quantity)}">
          ${errors.quantity ? `<div class="field-error">${escapeHtml(errors.quantity)}</div>` : ''}
        </div>

        <div class="form-group">
          <label for="buyerType">Buyer Category</label>
          <select id="buyerType" name="buyerType" required>
            <option value="regular" ${selectedType === 'regular' ? 'selected' : ''}>Regular (0% discount)</option>
            <option value="student" ${selectedType === 'student' ? 'selected' : ''}>Student (&minus;20% discount)</option>
            <option value="senior" ${selectedType === 'senior' ? 'selected' : ''}>Senior (&minus;30% discount)</option>
          </select>
          ${errors.buyerType ? `<div class="field-error">${escapeHtml(errors.buyerType)}</div>` : ''}
        </div>

        <div class="form-group">
          <label for="daysBefore">Days Before Event</label>
          <input type="number" id="daysBefore" name="daysBefore" min="0" max="3650" step="1" required value="${escapeHtml(values.daysBefore)}">
          ${errors.daysBefore ? `<div class="field-error">${escapeHtml(errors.daysBefore)}</div>` : ''}
        </div>

        <button type="submit">Calculate Total</button>
      </form>
    </section>
  `;

  return renderLayout('Event Ticketing Calculator — Error', body);
}

function renderResultPage(record, recentHistory) {
  const { input, result } = record;
  const categoryLabels = {
    standard: 'Standard Rate (No Discounts)',
    discounted: 'Single Discount Applied',
    'max-savings': 'Multi-Discount Saver'
  };

  const badgeClass = `badge-${result.category}`;
  const badgeLabel = categoryLabels[result.category] || result.category;

  const historyRows = recentHistory.slice(0, 10).map((item) => `
    <tr>
      <td>${escapeHtml(item.input.basePrice)} KZT</td>
      <td>${escapeHtml(item.input.quantity)}</td>
      <td>${escapeHtml(item.input.buyerType)}</td>
      <td>${escapeHtml(item.input.daysBefore)} d</td>
      <td><strong>${escapeHtml(item.result.total)} KZT</strong></td>
    </tr>
  `).join('');

  const body = `
    <section class="card">
      <h2>Calculation Result</h2>
      <p style="margin-bottom: 1rem;">
        <span class="badge ${badgeClass}">${escapeHtml(badgeLabel)}</span>
      </p>

      <div class="result-grid">
        <div class="metric">
          <div class="metric-label">Price Per Ticket</div>
          <div class="metric-value">${escapeHtml(result.pricePerTicket)} KZT</div>
        </div>
        <div class="metric">
          <div class="metric-label">Service Fee (5%)</div>
          <div class="metric-value">${escapeHtml(result.serviceFee)} KZT</div>
        </div>
        <div class="metric">
          <div class="metric-label">Final Total</div>
          <div class="metric-value">${escapeHtml(result.total)} KZT</div>
        </div>
      </div>

      <p><strong>Input:</strong> Base price ${escapeHtml(input.basePrice)} KZT &times; ${escapeHtml(input.quantity)} ticket(s), buyer: ${escapeHtml(input.buyerType)}, ${escapeHtml(input.daysBefore)} day(s) before event.</p>
      <p style="margin-top: 0.4rem;"><strong>Discounts Applied:</strong> ${escapeHtml(result.discountsApplied.join(', '))}</p>

      <div class="actions">
        <a href="/" class="btn">Calculate Again</a>
        <a href="#recent-history" class="btn btn-secondary">Last 10 Calculations</a>
      </div>
    </section>

    <section class="card" id="recent-history">
      <h2>Last 10 Calculations</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Base Price</th>
              <th>Qty</th>
              <th>Buyer</th>
              <th>Days Before</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${historyRows || '<tr><td colspan="5">No history yet.</td></tr>'}
          </tbody>
        </table>
      </div>
    </section>
  `;

  return renderLayout('Ticket Price Result — Variant 5', body);
}

const server = http.createServer(async (req, res) => {
  const startTime = process.hrtime.bigint();
  const urlObj = new URL(req.url, 'http://localhost');
  const pathname = urlObj.pathname;
  const method = req.method;

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1e6;
    console.log(`${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
  });

  try {
    if (pathname === '/') {
      if (method !== 'GET') {
        res.writeHead(405, { Allow: 'GET', 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Method Not Allowed');
      }
      const html = await fs.readFile(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
      return sendHtml(res, 200, html);
    }

    if (pathname === '/style.css') {
      if (method !== 'GET') {
        res.writeHead(405, { Allow: 'GET', 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Method Not Allowed');
      }
      const css = await fs.readFile(path.join(PUBLIC_DIR, 'style.css'), 'utf8');
      return sendCss(res, css);
    }

    if (pathname === '/about') {
      if (method !== 'GET') {
        res.writeHead(405, { Allow: 'GET', 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Method Not Allowed');
      }
      const aboutBody = `
        <section class="card">
          <h2>About This Project</h2>
          <p><strong>Student Name:</strong> Tamiris Kashay</p>
          <p><strong>Student ID:</strong> 255870</p>
          <p><strong>Course:</strong> Web Technologies 2 (Back End) — WT (B) 1208</p>
          <p><strong>Variant:</strong> Variant 5 — Event Ticketing</p>
          <p style="margin-top: 0.75rem;">
            This server is built using only built-in Node.js modules (<code>http</code>, <code>fs/promises</code>, <code>crypto</code>, <code>url</code>, <code>path</code>) without Express or external dependencies.
          </p>
          <div class="actions">
            <a href="/" class="btn">Back to Calculator</a>
          </div>
        </section>
      `;
      return sendHtml(res, 200, renderLayout('About — Variant 5', aboutBody));
    }

    if (pathname === '/calculate') {
      if (method !== 'POST') {
        res.writeHead(405, { Allow: 'POST', 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Method Not Allowed');
      }

      let rawBody;
      try {
        rawBody = await readBody(req);
      } catch (err) {
        if (err.code === 'PAYLOAD_TOO_LARGE') {
          return sendHtml(res, 413, renderLayout('413 Payload Too Large', '<section class="card"><h2>413 Payload Too Large</h2><p>Request body exceeds the 10 KB limit.</p><div class="actions"><a href="/" class="btn">Go Back</a></div></section>'));
        }
        throw err;
      }

      const validation = validateInput(rawBody);
      if (!validation.ok) {
        return sendHtml(res, 400, renderFormPage(rawBody, validation.errors));
      }

      const result = calculateTicketPrice(validation.values);
      const record = {
        id: crypto.randomUUID(),
        input: validation.values,
        result,
        createdAt: new Date().toISOString()
      };

      await appendHistory(record);
      const history = await readHistory();
      return sendHtml(res, 200, renderResultPage(record, history));
    }

    if (pathname === '/api/calculate') {
      if (method !== 'GET') {
        res.writeHead(405, { Allow: 'GET', 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'MethodNotAllowed', message: 'Use GET' }));
      }

      const query = parseQuery(urlObj);
      const validation = validateInput(query);
      if (!validation.ok) {
        return sendJson(res, 400, {
          error: 'ValidationError',
          details: validation.errors
        });
      }

      const result = calculateTicketPrice(validation.values);
      const createdAt = new Date().toISOString();
      const record = {
        id: crypto.randomUUID(),
        input: validation.values,
        result,
        createdAt
      };

      await appendHistory(record);

      return sendJson(res, 200, {
        input: validation.values,
        result,
        calculatedAt: createdAt
      });
    }

    if (pathname === '/api/history') {
      if (method === 'GET') {
        const limitRaw = urlObj.searchParams.get('limit');
        let limit = 20;
        if (limitRaw !== null) {
          const parsedLimit = Number(limitRaw);
          if (limitRaw.trim() === '' || !Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
            return sendJson(res, 400, {
              error: 'ValidationError',
              details: { limit: 'Limit must be an integer between 1 and 100' }
            });
          }
          limit = parsedLimit;
        }

        const history = await readHistory();
        return sendJson(res, 200, history.slice(0, limit));
      }

      if (method === 'DELETE') {
        await clearHistory();
        res.writeHead(204, { Allow: 'GET, DELETE' });
        return res.end();
      }

      res.writeHead(405, { Allow: 'GET, DELETE', 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'MethodNotAllowed', message: 'Use GET or DELETE' }));
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'NotFound', message: 'API endpoint not found' });
    }

    return sendHtml(
      res,
      404,
      renderLayout('404 Not Found', '<section class="card"><h2>404 — Page Not Found</h2><p>The page you requested does not exist.</p><div class="actions"><a href="/" class="btn">Return Home</a></div></section>')
    );
  } catch (err) {
    console.error('Server error:', err);
    if (res.headersSent) return;
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 500, { error: 'InternalServerError', message: 'An unexpected error occurred' });
    }
    return sendHtml(
      res,
      500,
      renderLayout('500 Server Error', '<section class="card"><h2>500 — Internal Server Error</h2><p>Something went wrong on the server.</p></section>')
    );
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});