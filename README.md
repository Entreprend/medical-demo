# Centre Médical Voltaire — site vitrine

Site statique (HTML / CSS / JS vanilla) + une fonction serverless pour le chatbot IA.
Prêt à déployer sur **Vercel**.

## Structure

```
index.html          Page unique (nav, hero, spécialités, médecins, contact, footer, chatbot)
css/style.css        Styles + animations
js/main.js           Menu, animations au scroll, barre RDV, formulaire, chatbot
api/chat.js          Fonction serverless — assistant IA (Anthropic / Claude)
sitemap.xml          Sitemap (racine)
robots.txt           Robots (racine)
vercel.json          cleanUrls + en-têtes de sécurité
```

## Variable d'environnement

| Nom | Description |
| --- | --- |
| `ANTHROPIC_API_KEY` | Clé API Anthropic, requise par `api/chat.js` |

```bash
vercel env add ANTHROPIC_API_KEY
```

Modèle utilisé : `claude-sonnet-4-5` · `max_tokens: 300`.

## Développement local

```bash
npm i -g vercel
vercel dev        # sert le site + /api/chat sur http://localhost:3000
```

Sans Vercel CLI, on peut servir les fichiers statiques (`npx serve`), mais le
chatbot renverra une erreur tant que `/api/chat` n'est pas disponible.

## Déploiement

```bash
vercel          # préversion
vercel --prod   # production
```

Aucune configuration de build : Vercel sert la racine en statique et détecte
automatiquement `api/chat.js` comme fonction Node.js.

## Webhook du formulaire de contact

Le formulaire envoie un `POST` JSON vers :

```
https://automate607.app.n8n.cloud/webhook/centre-voltaire
```

Champs : `nom`, `email`, `telephone`, `specialite`, `message`, `source`, `page`, `date`.
Le workflow n8n correspondant est à créer.

## Notes

- Site démo — données et médecins fictifs.
- Domaine de référence dans le SEO / sitemap : `https://centre-voltaire.fr` (à adapter).
