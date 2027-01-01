# Sideseam

A clothing store frontend with a virtual fitting room and a styling assistant. Demo data only: there is no server, and no real orders or payments.

    npm install
    npm run dev       # http://localhost:5173
    npm run build     # type-check and production build into dist/

Built with React, TypeScript, Vite, Tailwind CSS 4, Motion, Lenis, Zustand and React Router.

| Where | What |
| --- | --- |
| `src/data/products.ts` | The catalogue, one line per product |
| `src/data/content.ts` | Collections, journal, stores, FAQs, jobs |
| `src/components/Model3D.tsx`, `src/three/` | The 3D fitting-room models: loading, fabrics, lighting, movement |
| `public/3d/` | The models themselves, for a female and a male body |
| `tools/models/` | The scripts that generated the models, and their licence |
| `src/components/Figure.tsx` | A drawn figure, used only when a browser cannot show 3D |
| `src/lib/assistant.ts` | Stitch, the rule-based assistant. Replace `reply()` to connect a real model |
| `src/store.ts` | Bag, wishlist, looks, orders, saved in localStorage |
| `src/index.css` | Colours, type scale and button styles |

Hosting: all routes must fall back to `index.html`.

Photos are loaded from Unsplash and Pexels; `public/cut` holds background-removed versions of some of them. Some show third-party brands or identifiable people, so review or replace them before commercial use.
