# Mise à jour : photos, détail produit, lien admin, paiement manuel
1. Supabase > SQL Editor : colle `update.sql` puis Run.
2. Dans TON `js/config.js` (ne le remplace pas, il contient tes clés), ajoute après WHATSAPP :
   PAY_WAVE:"77 123 45 67",   // numéro Wave de la boutique
   PAY_OM:"77 123 45 67"      // numéro Orange Money de la boutique
   (sans oublier la virgule après la ligne WHATSAPP)
3. Envoie sur GitHub : index.html, admin.html, css/style.css, js/app.js, js/admin.js (mêmes chemins).
