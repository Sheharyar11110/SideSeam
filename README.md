<div align="center">

<img src="public/favicon.svg" alt="" width="72" />

# Sideseam

**Wear it first. Buy it second.**

A clothing store with a 3D fitting room. Dress a model in any of 90 pieces, swap colours,<br />
layer a coat on top, then add the whole outfit to your bag.

![React 19](https://img.shields.io/badge/React_19-12183a?style=flat-square&logo=react&logoColor=white)
![TypeScript 7](https://img.shields.io/badge/TypeScript_7-2b37c9?style=flat-square&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-12183a?style=flat-square&logo=threedotjs&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS_4-2b37c9?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite_8-ff7a1a?style=flat-square&logo=vite&logoColor=white)

[Quick start](#quick-start) · [Features](#features) · [How it works](#how-it-works) · [Customise](#customise) · [Deploy](#deploy)

<img src="docs/screenshots/fitting-room.webp" alt="The fitting room: a 3D model wearing a terracotta bomber, white tee, straight jeans, trainers and sunglasses, with the wardrobe on the left and the outfit total on the right" width="100%" />

</div>

## Why Sideseam

Most clothing stores show one garment at a time and leave you to imagine the outfit. Sideseam starts with the outfit. Every piece in the catalogue can be worn in the fitting room, with others, in every colour it comes in, before it goes in the bag.

## Quick start

You need [Node.js](https://nodejs.org) 22.22 or newer.

```bash
git clone https://github.com/Sheharyar11110/SideSeam.git
cd SideSeam
npm install
npm run dev
```

Open <http://localhost:5173>, then go straight to [`/try-on`](http://localhost:5173/try-on).

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Type-checks, then builds for production into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run typecheck` | Type-checks only |

## Features

### The fitting room

- **Dress a 3D model** by dragging or tapping tops, bottoms, dresses, jackets, shoes, bags and extras.
- **Make the model yours:** female or male body, three builds, five skin tones, and a choice of hairstyles and hair colours.
- **Style the details:** change colours, tuck the top in, switch between seven backdrops, turn and zoom.
- **Experiment freely** with shuffle and undo (<kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Z</kbd>).
- **Keep the result:** save a look, download it as an image, or add every piece to the bag at once.

### Stitch, the styling assistant

Ask for an outfit, a size, a gift within budget or the status of an order. Stitch replies with products, and a suggested outfit opens in the fitting room in one click.

> *"Build me a wedding guest outfit"* · *"Show me jackets under $150"* · *"What size am I at 175 cm and 70 kg?"*

### The store

- **Browse:** 12 categories, search, collections, new arrivals and sale. Filters live in the URL, so any filtered view can be shared.
- **Decide:** wishlist, side-by-side comparison of up to four pieces, size guide and suggested pairings.
- **Order:** bag, discount codes, three delivery options, checkout, and order tracking.
- **Account:** order history, addresses, saved looks and reward points.
- **Read:** lookbook, journal, materials, stores and help.

Light and dark themes are built in, and animation respects the reduced-motion setting.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.webp" alt="Home page with the headline Wear it first. Buy it second." /></td>
    <td width="50%"><img src="docs/screenshots/assistant.webp" alt="Stitch suggesting a four-piece wedding guest outfit for $428" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Home</sub></td>
    <td align="center"><sub>Stitch, the styling assistant</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/product.webp" alt="Product page for the Terracotta Bomber with colours, sizes and a try-on button" /></td>
    <td width="50%"><img src="docs/screenshots/fitting-room.webp" alt="The 3D fitting room" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Product page</sub></td>
    <td align="center"><sub>Fitting room</sub></td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
    C[Catalogue] --> S[Store pages]
    C --> A[Stitch]
    S -->|Try it on| P[Current outfit]
    A -->|Try the whole look| P
    P --> T[3D stage]
    M[Body and garment models] --> T
    F[Fabrics and prints] --> T
    P -->|Add outfit| B[Bag and checkout]
```

- **One catalogue drives everything.** A product's line sets its price, photos, colours, garment shape and fabric, so the shop, the assistant and the fitting room always agree.
- **Garments are real 3D models.** Each shape is made for both bodies, then coloured and textured on demand as denim, knit, leather, satin and more.
- **3D loads only when needed.** The engine is a separate download, models are compressed, and each one is fetched once. Without WebGL 2, a drawn figure takes over.
- **Your session is remembered.** The bag, wishlist, looks and orders are saved in the browser and are still there on the next visit.

### Project structure

```text
src/
├── pages/            Store, fitting room, checkout, account, editorial and help
├── components/       Shared interface, chat, 3D model and drawn fallback
├── three/            3D stage: loading, lighting, movement and fabrics
├── data/             Product catalogue and editorial content
├── lib/assistant.ts  Stitch
├── store.ts          Bag, wishlist, outfit, looks and orders
└── index.css         Colours, type scale and buttons
public/3d/            Body, hair and garment models, with textures
tools/models/         Scripts that generated the 3D models
```

### Built with

[React](https://react.dev) and [React Router](https://reactrouter.com) · [TypeScript](https://www.typescriptlang.org) · [Three.js](https://threejs.org) · [Tailwind CSS](https://tailwindcss.com) · [Zustand](https://zustand.docs.pmnd.rs) · [Motion](https://motion.dev) · [Lenis](https://lenis.darkroom.engineering) · [Vite](https://vite.dev)

## Customise

| To change | Edit |
| --- | --- |
| Products and prices | [`src/data/products.ts`](src/data/products.ts), one line per product |
| Collections, journal, stores, FAQs | [`src/data/content.ts`](src/data/content.ts) |
| Colours, type and buttons | [`src/index.css`](src/index.css) |
| Discount codes and free-delivery threshold | [`src/store.ts`](src/store.ts) |
| The assistant's answers | [`src/lib/assistant.ts`](src/lib/assistant.ts) |
| Garment shapes and fit | [`tools/models/`](tools/models/README.md) |

**Add a product** by adding a line to the catalogue in this order:

```text
name | price/was | category | w, m or wm | photos | colours | shape:fabric:accent | material | description | tags
```

For example:

```text
Everyday White Tee|28|tees|wm|p6311652|White,Black,Grey marl|tee|100% organic cotton, 180 gsm|The one you buy three of.|best essential
```

It appears in the shop, in search and in the fitting room. Photo IDs start with `u` for Unsplash or `p` for Pexels, and colours must be named in the palette in the same file.

**Connect a language model** by replacing `reply()` in [`src/lib/assistant.ts`](src/lib/assistant.ts). Stitch is rule-based by default and needs no API key.

## Deploy

Run `npm run build` and publish `dist/` at the root of a domain. Configure the host to serve `index.html` for any path that doesn't match a file, so that links such as `/product/terracotta-bomber` open directly.

## Before you launch

Sideseam is a demo store. Its products, orders and accounts are sample data, and checkout takes no payment. To trade for real, connect your own accounts, orders and payment provider.

Photos come from [Unsplash](https://unsplash.com) and [Pexels](https://www.pexels.com). Some show third-party brands or identifiable people, so review or replace them before commercial use.

## Credits

Bodies, skins, hair, shoes, the cap, the fedora and the glasses frames come from the [MakeHuman community](http://www.makehumancommunity.org), released under CC0. Clothes, bags and jewellery were generated for this project. See [`tools/models`](tools/models/README.md) for details.
