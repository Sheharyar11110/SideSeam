# 3D model generator

These scripts built everything in `public/3d`. The website does not need them to run; keep them if you want to add garment shapes or change a fit.

- `body.py` builds the female and male bodies and the pose.
- `cloth.py` cuts, drapes and flattens cloth. `garments.py` and `wardrobe.py` hold the patterns (sleeve length, ease, hems, collars).
- `assets.py` fits hair, shoes, hats and glasses, and makes bags, belts and jewellery.
- `fabric.py` draws the fabric tiles.
- `pack3d.mjs` compresses the results: `node tools/models/pack3d.mjs <folder with female/ and male/>` from the project root.

Python packages: numpy, scipy, numba, pillow. The scripts read the MakeHuman source files from an `mh` folder beside them, which is not included because of its size (about 800 MB): `base.obj`, the rig, the `macrodetails` targets, and the CC0 asset packs `makehuman_system_assets`, `hair01`, `shoes01`, `glasses01` and `hats01`.

## Licence of the source models

Bodies, skins, hair, shoes, the cap, the fedora and the glasses frames come from the MakeHuman community and were released under CC0 (free for commercial use, no credit required): http://www.makehumancommunity.org. Clothes, bags and jewellery were generated for this project.
