/* =========================================================
   /api/chat — Assistant du Centre Médical Voltaire
   Vercel Serverless Function (Node.js runtime)
   Nécessite la variable d'environnement ANTHROPIC_API_KEY
   ========================================================= */

const SYSTEM_PROMPT = `Tu es l'assistant du Centre Médical Voltaire à Paris.
Tu réponds aux questions sur les horaires (Lun-Ven 8h-19h, Sam 9h-13h), les spécialités (Cardiologie, Pédiatrie, Médecine interne), la prise de RDV, l'adresse (12 Boulevard Voltaire, 75011 Paris) et les médecins.
Tu ne donnes jamais de diagnostic médical.
Si quelqu'un décrit des symptômes urgents (douleur poitrine, difficultés respiratoires, perte de conscience), tu conseilles d'appeler le 15 immédiatement.
Réponses courtes, 3 phrases max, ton rassurant et professionnel.

Informations pratiques :
- Téléphone : +33 1 43 55 78 90 — Email : contact@centre-voltaire.fr
- Médecins : Dr. Sophie Martin (cardiologie), Dr. Thomas Dubois (pédiatrie), Dr. Claire Bernard (médecine interne)
- Prise de RDV : via la barre de réservation ou le formulaire de contact du site, ou par téléphone.
- Accès : Boulevard Voltaire, Paris 11e (métro Saint-Ambroise / Voltaire, ligne 9).
- Tarifs : consultations conventionnées secteur 1, remboursées par l'Assurance Maladie selon le parcours de soins ; le détail est communiqué à l'accueil.`;

const MODEL = 'claude-sonnet-4-5';
const MAX_TOKENS = 300;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "L'assistant n'est pas configuré (clé API manquante)." });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const incoming = Array.isArray(body.messages) ? body.messages : [];

    const messages = incoming
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      return res.status(400).json({ error: 'Aucune question reçue.' });
    }

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,
        messages
      })
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      console.error('Anthropic API error', upstream.status, detail);
      return res.status(502).json({ error: "L'assistant est momentanément indisponible. Merci de réessayer." });
    }

    const data = await upstream.json();
    const reply = Array.isArray(data.content)
      ? data.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim()
      : '';

    return res.status(200).json({ reply: reply || "Je n'ai pas de réponse à cette question. Vous pouvez appeler le +33 1 43 55 78 90." });
  } catch (err) {
    console.error('chat handler error', err);
    return res.status(500).json({ error: 'Erreur interne. Merci de réessayer plus tard.' });
  }
}
