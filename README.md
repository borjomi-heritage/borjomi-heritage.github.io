# Borjomi Heritage Atlas (`ბორჯომის კულტურული მემკვიდრეობის რუკა`)

An interactive cultural heritage map of Borjomi Municipality and the historical Tori Gorge in Georgia — featuring fortresses, medieval churches, monastery ruins, historic palaces, bridges, and archaeological sites.

**Live Map:** https://borjomi-heritage.github.io/

## Public Atlas Features
- **17 Curated Georgian Cultural Heritage Sites** stored in `sites.json` with verified coordinates, Georgian script names, historical eras, architectural highlights, and access notes.
- **Interactive Leaflet Map** with 4 map styles (`Terrain`, `Atlas`, `Satellite`, `Clean`) and custom color-coded category pins.
- **Search & Multi-Filter Explorer** by category, historical period, or text query.
- **Read-Only Public Access:** Public visitors can explore the full heritage map cleanly without editing controls.

## Owner-Only Curator Mode
- Only the repository owner with write access to `borjomi-heritage/borjomi-heritage.github.io` can unlock editing via the **Curator** lock button using a fine-grained GitHub Personal Access Token (`Contents: Read and write` scoped strictly to this repository).
- In Curator Mode, the owner can **Drop Pin on Map**, **Add / Edit / Delete** heritage sites (with optional photos), and click **Publish Live** to commit `sites.json` straight to `main`, automatically updating https://borjomi-heritage.github.io/ for all visitors.
