# reading-tracker

Folio is a mobile React reading journal for studying fiction. Open a book to log pages, capture a passage and analyse technique. Use Practice to write a scene and find it in Notebook. The five sample books use illustrative progress and page counts. Remove them before starting your own library.

## Hosting

The prebuilt site lives at the root and also in `docs/`. In GitHub Pages settings select **Deploy from a branch**, **main**, **/ (root)** and save. No custom workflow is required. Open https://yendavavlis.github.io/reading-tracker/ after deployment. On Android, open in Chrome and choose **Install and create shortcut** or **Add to Home screen**, then **Install**. Wait until Settings shows offline readiness before disconnecting.

Books, notes and drafts stay in local browser storage. There is no account or automatic sync. Other pages on the same origin can access local storage. Keep regular JSON backups in a private location. Restoring replaces your library. Never commit personal backups to this public repository.

## Development

With Node 24 run `npm ci`, then `npm run build`. Edit the sources in `src/`. Commit source and both regenerated outputs together. Test using `npx vite preview --outDir docs` from localhost. The production build includes the offline worker and bundled fonts.

## Importing books

Choose **Add book → Import PDF or EPUB**, review the title and author and save. To attach or replace a copy, select a personal book and choose **Edit book**. Open **Read book** to resume. Use the pen for a note at your current location.

PDFs use page numbers and adjustable zoom. EPUBs use spine sections with adjustable text size and approximate scroll position. EPUB content is reflowed using basic formatting and embedded raster images. Interactive content, fixed layouts and exact typography are not reproduced. Use unprotected books. Large or complex documents may exceed mobile memory or storage.

Files live in IndexedDB on the device and are excluded from JSON backups. Keep the originals to reattach after a device change. Removing a book also removes its saved file. The application does not upload book data.

## Reading preferences and goals

In a book, use the sliders icon for Paper, Sepia, Dusk and Night. PDF filters affect images too. EPUBs also offer three fonts and three line heights. Focus mode hides controls until you tap the page. Swipe horizontally between pages or sections when the content fits the screen. Reduced motion disables GSAP transitions.

Tap the activity strip below the current book to change the 15-minute default, turn the goal off with zero, or log time outside Folio. A minute on a local calendar day counts toward the streak. The timer measures time with the loaded book visible, including idle reading time, and pauses when hidden or while changing appearance. It cannot verify attention. Reading time and goals are included in JSON backups. Older backups leave the current activity history intact. Reader appearance stays on the device.

## Reading music

Tap the music note in the library or reader, choose **Add songs**, then select local audio files. Press Play and close the panel to listen while reading. Tap the waveform to return to the player. It supports seeking, volume, next and previous tracks, shuffle and repeat (off, playlist or song). After a reload the last track is paused until you start it again.

The playlist is stored in this browser in a separate IndexedDB database. No audio files are uploaded or included in backups. Keep the originals elsewhere. Removing a song removes the Folio copy only. Format support depends on the device, browser and codec. Protected downloads from subscription apps are not supported.
