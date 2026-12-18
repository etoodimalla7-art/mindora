# MINDORA — Site Public Performance, SEO & Lighthouse Notes (Lot 4)

Date : 2026-12-18  
Périmètre : `/`, `/download`, `/how-it-works`, `/features`, `/pricing`, `/faq`, `/help`, `/about`, `/contact`, `/privacy`, `/terms`, `/cookies`.

> **Note factuelle d'environnement** : Aucun binaire Chrome/Lighthouse CLI headless complet n'est exécuté contre un domaine de production déployé dans cette sandbox Linux. Aucun score numérique Lighthouse simulé n'est revendiqué ici : seules les optimisations réellement appliquées et les tailles d'actifs mesurées sont consignées ci-dessous.

---

## 1. Optimisations réellement appliquées

### Images (PNG → WebP + dimensions explicites + lazy loading)
| Actif | Original (`store_assets/` / `public/`) | Optimisé (`public/`) | Réduction |
| :--- | ---: | ---: | ---: |
| `screenshot-01-dashboard` | 283 K (PNG 1080×1920) | **25 K** (WebP 540×960) | -91,2 % |
| `screenshot-02-ai-tutor` | 261 K (PNG 1080×1920) | **24 K** (WebP 540×960) | -90,8 % |
| `screenshot-03-mock-exam` | 288 K (PNG 1080×1920) | **21 K** (WebP 540×960) | -92,7 % |
| `screenshot-04-past-papers` | 258 K (PNG 1080×1920) | **23 K** (WebP 540×960) | -91,1 % |
| `screenshot-05-flashcards` | 263 K (PNG 1080×960/1920) | **23 K** (WebP 540×960) | -91,3 % |
| `screenshot-06-study-groups` | 254 K (PNG 1080×1920) | **22 K** (WebP 540×960) | -91,3 % |
| `screenshot-07-progress` | 246 K (PNG 1080×1920) | **21 K** (WebP 540×960) | -91,5 % |
| `screenshot-08-onboarding` | 262 K (PNG 1080×1920) | **21 K** (WebP 540×960) | -92,0 % |
| `mindora_logo` | 210 K (PNG) | **5,7 K** (WebP 192×192) | -97,3 % |
| **Total (8 captures)** | **2 115 K** | **182 K** | **-91,4 %** |

* `screenshot-01-dashboard.webp` est préchargée dans `index.html` (`<link rel="preload" as="image" type="image/webp" fetchpriority="high" />`).
* Toutes les balises `<img>` via `AppScreenshot` déclarent `width={540} height={960}` (prévention CLS), `loading="lazy"` et `decoding="async"` hors hero/LCP.
* `MindoraLogo` charge désormais `/mindora_logo.webp` (`width={48} height={48} decoding="async"`).

### Polices (suppression du blocage de rendu)
* Suppression des imports Google Fonts inutilisés et bloquants (`DM Sans` et `Plus Jakarta Sans`) dans `index.html`.
* `Manrope` reste bundlée localement via `@fontsource/manrope` (aucune requête réseau externe bloquante pour le texte principal).
* `JetBrains Mono` est chargée en asynchrone (`media="print" onload="this.media='all'"` + fallback `<noscript>`).

### JavaScript & découpage de code (code splitting)
* Toutes les pages publiques (`PublicHomeView`, `FeaturesPage`, `HowItWorksPage`, `DownloadPage`, `PricingPage`, `PublicHelpPage`, `PublicAboutPage`, `ContactPage`, `LegalPage`, `NotFoundPage`) sont chargées via `React.lazy()` + `<Suspense>`.
* Tailwind CSS v4 purge automatiquement les classes inutilisées au build Vite.

### SEO technique
* Balises dynamiques par route via `usePageSeo` : `title`, `description`, `robots`, `canonical`, `og:title`, `og:description`, `og:url`, `og:image`, `og:locale`, `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`.
* Données structurées JSON-LD :
  * `MobileApplication` sur `/` et `/download` avec `aggregateRating` **uniquement lorsque des avis approuvés réels existent** (0 faux avis).
  * `FAQPage` sur `/faq`, `/help`, `/pricing` et `/download`.
  * `HowTo` sur `/how-it-works`.
* `public/robots.txt` mis à jour (`Disallow: /admin`, `/api/`, `/settings`, `/messages`, `/profile`).
* `public/sitemap.xml` enrichi avec `/download`, `/how-it-works` et `/faq`.

### Confidentialité & Analytics
* `src/utils/analytics.ts` bloque strictement `initAnalytics()`, `trackEvent()` et `identifyUser()` tant que `mindora_cookie_consent_v1 !== "accepted"`.
* Respect de `Do Not Track` (`respect_dnt: true`).
* Page `/cookies` interactive permettant d'accepter la mesure d'audience anonymisée, de rester en cookies essentiels uniquement, ou de réafficher la bannière.

### Accessibilité & contrôles transversaux
* `0` élément `<select>` natif dans `src/site/` et `src/screens/AdminReviewsView.tsx`.
* Attributs `alt` bilingues FR/EN sur toutes les captures réelles.
* Attributs `aria-expanded` sur les accordéons FAQ et menus mobiles, `aria-label` sur les notes en étoiles et contrôles de tri.
* Cibles tactiles `min-h-[40px]`–`min-h-[44px]` sur les CTAs, onglets, modales et boutons de modération.

---

## 2. Audit Lighthouse réel à exécuter après déploiement

Sur l'URL publique HTTPS déployée (ex. `https://mindora.dev`) :

```bash
npx lighthouse https://mindora.dev/ --output=html --output-path=./lighthouse-home.html --chrome-flags="--headless=new"
npx lighthouse https://mindora.dev/download --output=html --output-path=./lighthouse-download.html --chrome-flags="--headless=new"
npx lighthouse https://mindora.dev/how-it-works --output=html --output-path=./lighthouse-how-it-works.html --chrome-flags="--headless=new"
npx lighthouse https://mindora.dev/faq --output=html --output-path=./lighthouse-faq.html --chrome-flags="--headless=new"
```

| Page | Performance | Accessibility | Best Practices | SEO | Statut |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `/` | À mesurer en prod | À mesurer en prod | À mesurer en prod | À mesurer en prod | Non exécuté (sandbox) |
| `/download` | À mesurer en prod | À mesurer en prod | À mesurer en prod | À mesurer en prod | Non exécuté (sandbox) |
| `/how-it-works` | À mesurer en prod | À mesurer en prod | À mesurer en prod | À mesurer en prod | Non exécuté (sandbox) |
| `/faq` | À mesurer en prod | À mesurer en prod | À mesurer en prod | À mesurer en prod | Non exécuté (sandbox) |
