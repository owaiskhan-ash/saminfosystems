// Vercel serverless endpoint. The mail provider credentials remain server-side.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const configured = Boolean(process.env.RESEND_API_KEY && process.env.ENQUIRY_FROM);
  if (req.method === 'GET') return res.status(200).json({ available: configured });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  if (!configured) return res.status(503).json({ error: 'Email delivery is not configured' });
  const data = req.body || {};
  if (data.website) return res.status(400).json({ error: 'Invalid submission' });
  const clean = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const name = clean(data.name, 120), email = clean(data.email, 254), company = clean(data.company, 160), need = clean(data.need, 100), message = clean(data.message, 4000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !need || /[\r\n]/.test(email)) return res.status(400).json({ error: 'Please provide a valid name, email and service.' });
  // Fixed recipient: visitors cannot turn the endpoint into a general-purpose email relay.
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.ENQUIRY_FROM, to: ['sales@saminfosystems.com'], reply_to: email, subject: 'Website quote enquiry', text: `Name: ${name}\nEmail: ${email}\nCompany: ${company}\nService: ${need}\n\nMessage:\n${message}` })
    });
    if (!response.ok) return res.status(502).json({ error: 'Delivery failed' });
    return res.status(200).json({ sent: true });
  } catch { return res.status(502).json({ error: 'Delivery failed' }); }
};
