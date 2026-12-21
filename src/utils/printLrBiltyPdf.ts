import type { BookingTrip, CompanyWorkspace } from '../types/fleet';

function formatINRPlain(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function printLrBiltyPdf(trip: BookingTrip, company: CompanyWorkspace): void {
  const win = window.open('', '_blank', 'width=900,height=1100');
  if (!win) {
    alert('Please allow pop-ups in your browser to print the LR / Consignment Note.');
    return;
  }

  const totalCharges = trip.baseFreight + trip.fastagToll;
  const balanceDue = Math.max(0, totalCharges - trip.advancePaid);
  const issueDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>LR / Consignment Note - ${escapeHtml(trip.bookingCode)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #111827;
      margin: 0;
      padding: 24px;
      background: #f3f4f6;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #ffffff;
      border: 2px solid #111827;
      padding: 24px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111827;
      padding-bottom: 14px;
      margin-bottom: 16px;
    }
    .brand h1 { margin: 0 0 4px; font-size: 24px; letter-spacing: -0.02em; }
    .brand p { margin: 2px 0; font-size: 12px; color: #374151; }
    .lr-badge {
      text-align: right;
      background: #111827;
      color: #ffffff;
      padding: 10px 14px;
      border-radius: 6px;
    }
    .lr-badge .label { font-size: 10px; text-transform: uppercase; opacity: 0.75; letter-spacing: 0.08em; }
    .lr-badge .code { font-size: 18px; font-weight: 700; font-family: monospace; margin-top: 2px; }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 14px;
    }
    .box {
      border: 1px solid #d1d5db;
      border-radius: 6px;
      padding: 10px 12px;
      font-size: 12px;
    }
    .box h3 {
      margin: 0 0 6px;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #6b7280;
    }
    .box p { margin: 3px 0; }
    .box strong { color: #111827; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #111827;
      padding: 8px 10px;
      text-align: left;
    }
    th {
      background: #f3f4f6;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .right { text-align: right; }
    .sigs {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 16px;
      margin-top: 28px;
    }
    .sig-box {
      border-top: 1px dashed #6b7280;
      padding-top: 6px;
      font-size: 11px;
      text-align: center;
      color: #374151;
    }
    .note {
      margin-top: 18px;
      font-size: 10px;
      color: #6b7280;
      display: flex;
      justify-content: space-between;
    }
    .actions {
      max-width: 820px;
      margin: 0 auto 14px;
      text-align: right;
    }
    .btn {
      background: #111827;
      color: #fff;
      border: none;
      padding: 10px 18px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .actions { display: none; }
      .sheet { border: 1.5px solid #111827; }
    }
  </style>
</head>
<body>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <h1>${escapeHtml(company.name)}</h1>
        <p>${escapeHtml(company.hub_city || 'India')}</p>
        ${company.gstin ? `<p><strong>GSTIN:</strong> ${escapeHtml(company.gstin)}</p>` : ''}
        <p><strong>Consignment Note / Lorry Receipt (LR)</strong></p>
      </div>
      <div class="lr-badge">
        <div class="label">LR / Booking No.</div>
        <div class="code">${escapeHtml(trip.bookingCode)}</div>
        <div style="font-size:11px;margin-top:4px;opacity:0.85;">Date: ${escapeHtml(issueDate)}</div>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <h3>Consignor / Customer</h3>
        <p><strong>${escapeHtml(trip.consignee)}</strong></p>
        <p>GSTIN: ${escapeHtml(trip.gstin || 'Unregistered')}</p>
        <p>Origin: <strong>${escapeHtml(trip.origin)}</strong></p>
      </div>
      <div class="box">
        <h3>Consignee / Delivery</h3>
        <p>Destination: <strong>${escapeHtml(trip.destination)}</strong></p>
        <p>ETA: ${escapeHtml(trip.eta || 'Scheduled')}</p>
        <p>E-Way Bill No.: ________________________</p>
      </div>
    </div>

    <div class="grid">
      <div class="box">
        <h3>Vehicle &amp; Driver Details</h3>
        <p>Vehicle No.: <strong style="font-family:monospace;">${escapeHtml(trip.vehicleReg)}</strong></p>
        <p>Driver Name: <strong>${escapeHtml(trip.driverName)}</strong></p>
        <p>Trip Start: ${escapeHtml(trip.tripStartDate || issueDate)} · Return: ${escapeHtml(trip.expectedReturnDate || 'TBD')}</p>
      </div>
      <div class="box">
        <h3>Dispatch Status &amp; Distance</h3>
        <p>Current Status: <strong>${escapeHtml(trip.status)}</strong></p>
        <p>Approx. Distance: <strong>${trip.distanceKm ? `${trip.distanceKm} km` : '—'}</strong></p>
        <p>Risk: Owner's Risk (Subject to Jurisdiction)</p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:55%;">Particulars / Freight Description</th>
          <th class="right">Amount (INR)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Basic Freight Charges (${escapeHtml(trip.origin)} → ${escapeHtml(trip.destination)})</td>
          <td class="right">${formatINRPlain(trip.baseFreight)}</td>
        </tr>
        <tr>
          <td>FASTag / Toll Charges</td>
          <td class="right">${formatINRPlain(trip.fastagToll)}</td>
        </tr>
        <tr>
          <td><strong>Total Freight &amp; Toll (Excl. GST)</strong></td>
          <td class="right"><strong>${formatINRPlain(totalCharges)}</strong></td>
        </tr>
        <tr>
          <td>Less: Advance Paid</td>
          <td class="right">- ${formatINRPlain(trip.advancePaid)}</td>
        </tr>
        <tr>
          <td><strong>Balance Freight Payable</strong></td>
          <td class="right"><strong>${formatINRPlain(balanceDue)}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="sigs">
      <div class="sig-box">Consignor Signature</div>
      <div class="sig-box">Driver Signature<br />(${escapeHtml(trip.driverName)})</div>
      <div class="sig-box">Receiver / POD Signature &amp; Stamp<br />Name &amp; Phone:</div>
    </div>

    <div class="note">
      <span>Generated by AarFleet · AarGa Hub Transport SaaS</span>
      <span>Driver Copy / Consignee Copy</span>
    </div>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

export function buildCustomerWhatsAppUrl(trip: BookingTrip, companyName: string): string {
  const msg =
    `Hello ${trip.consignee},\n` +
    `Live load update from *${companyName}*:\n` +
    `• Booking/LR: ${trip.bookingCode}\n` +
    `• Route: ${trip.origin} → ${trip.destination}\n` +
    `• Vehicle: ${trip.vehicleReg}\n` +
    `• Driver: ${trip.driverName}\n` +
    `• Status: *${trip.status}*\n` +
    `• ETA: ${trip.eta || 'Confirmed'}\n` +
    `Thank you for shipping with us!`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}
