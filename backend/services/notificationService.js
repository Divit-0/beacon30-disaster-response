const BREVO_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Emails all trusted contacts attached to an SOS request over HTTPS via the Brevo REST API.
 * Gracefully logs and exits without throwing if credentials are missing or a request fails.
 */
async function sendTrustedContactAlerts(sos) {
  try {
    const contacts = Array.isArray(sos?.trustedContacts)
      ? sos.trustedContacts.filter(
          (c) => c && typeof c.email === 'string' && c.email.trim().length > 0
        )
      : [];

    if (contacts.length === 0) {
      return { sent: 0, skipped: true };
    }

    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.EMAIL_USER;

    if (!apiKey || !senderEmail) {
      console.warn(
        '[notificationService] BREVO_API_KEY or EMAIL_USER is missing; skipping trusted contact email alerts.'
      );
      return { sent: 0, skipped: true };
    }

    const coords = sos.location?.coordinates;
    const hasCoords = Array.isArray(coords) && coords.length === 2;
    const [lng, lat] = hasCoords ? coords : [null, null];
    const mapsUrl = hasCoords
      ? `https://www.google.com/maps?q=${lat},${lng}`
      : null;

    const category = sos.category || 'EMERGENCY';
    const peopleCount = Number(sos.peopleCount) || 1;
    const triageScore = Number(sos.triageScore) || 0;
    const notes = sos.notes ? sos.notes.trim() : '';

    const subject = `URGENT SOS Alert — ${category} (Priority ${triageScore}/100)`;

    const results = await Promise.allSettled(
      contacts.map(async (contact) => {
        const contactName = contact.name?.trim() || 'Trusted Contact';
        const contactEmail = contact.email.trim();

        const htmlContent = `
          <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5; max-width: 560px;">
            <div style="background: #dc2626; color: #ffffff; padding: 14px 18px; border-radius: 10px 10px 0 0;">
              <h2 style="margin: 0; font-size: 18px;">Beacon30 Urgent SOS Alert</h2>
            </div>
            <div style="border: 1px solid #cbd5e1; border-top: none; padding: 18px; border-radius: 0 0 10px 10px;">
              <p style="margin-top: 0;">Hello <strong>${escapeHtml(contactName)}</strong>,</p>
              <p>An emergency SOS alert was just sent via <strong>Beacon30</strong> and you are listed as a trusted contact.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 14px;">
                <tr>
                  <td style="padding: 6px 0; color: #475569;">Category</td>
                  <td style="padding: 6px 0; font-weight: bold;">${escapeHtml(category)}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #475569;">People Count</td>
                  <td style="padding: 6px 0; font-weight: bold;">${peopleCount}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #475569;">Medical Need</td>
                  <td style="padding: 6px 0; font-weight: bold;">${sos.hasMedicalNeed ? 'Yes (Urgent)' : 'No'}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; color: #475569;">Triage Score</td>
                  <td style="padding: 6px 0; font-weight: bold;">${triageScore} / 100</td>
                </tr>
                ${
                  notes
                    ? `<tr>
                        <td style="padding: 6px 0; color: #475569;">Notes</td>
                        <td style="padding: 6px 0;">${escapeHtml(notes)}</td>
                      </tr>`
                    : ''
                }
              </table>
              ${
                mapsUrl
                  ? `<p style="margin: 18px 0;">
                      <a href="${mapsUrl}" style="display: inline-block; background: #0284c7; color: #ffffff; text-decoration: none; font-weight: bold; padding: 10px 16px; border-radius: 8px;">
                        Open Location in Google Maps
                      </a>
                    </p>
                    <p style="font-size: 12px; color: #64748b;">Link: <a href="${mapsUrl}">${mapsUrl}</a></p>`
                  : `<p style="font-size: 13px; color: #64748b;">Location coordinates unavailable.</p>`
              }
            </div>
          </div>
        `;

        const response = await fetch(BREVO_EMAIL_URL, {
          method: 'POST',
          headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            'api-key': apiKey,
          },
          body: JSON.stringify({
            sender: {
              name: 'Beacon30 Emergency Alert',
              email: senderEmail,
            },
            to: [
              {
                email: contactEmail,
                name: contactName,
              },
            ],
            subject,
            htmlContent,
          }),
        });

        if (!response.ok) {
          const errorBody = await response.text();
          throw new Error(
            `Brevo API rejected request (${response.status} ${response.statusText}): ${errorBody}`
          );
        }

        console.log(
          `[notificationService] Sent SOS alert email to ${contactEmail} via Brevo (status ${response.status}).`
        );
      })
    );

    let sent = 0;
    results.forEach((result, idx) => {
      if (result.status === 'fulfilled') {
        sent += 1;
      } else {
        console.error(
          `[notificationService] Failed to email trusted contact ${contacts[idx].email}:`,
          result.reason?.message || result.reason
        );
      }
    });

    return { sent, failed: results.length - sent };
  } catch (err) {
    console.error('[notificationService] Unexpected error sending alerts:', err.message);
    return { sent: 0, error: err.message };
  }
}

module.exports = {
  sendTrustedContactAlerts,
};
