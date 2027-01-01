# Folio 4.3

Folio is a mobile React reading journal for studying fantasy and science fiction. This release includes the 3.6, 3.8 and 4.0 through 4.3 feature sets.

## Publishing on GitHub Pages

Extract the release ZIP and place its contents in the root of the reading-tracker repository on main. Keep index.html, app.webmanifest and sw.js at that level alongside assets/ and decoders/. Commit the files together. Use the existing Pages setting for main and / (root). No build step or Actions workflow is needed.

Open the same site in the same Chrome profile. Once online, close and reopen the app to refresh the cached version. Look for Folio · 4.3 in Settings and wait for offline readiness before disconnecting. Do not clear site data to update. Existing files, music, reading time, notes and progress stay in the same browser at the same site path.

## Getting started with 4.3

Make a full backup on your phone **before** updating. Keep it separate from this release. Save your work and close other Folio tabs. The existing storage keys and database names are unchanged.

### 3.6 · Resume and recover

- When you jump from a saved study or search result, choose Return to go back or Stay here to change the saved position. Closing a preview keeps your place. EPUBs use a paragraph index and relative height where available, with a scroll fraction as fallback. Keep the same edition.
- In Reading atmosphere → Scenes, turn on Keep current mix before changing the backdrop. Silent ambience stays silent across scene changes. Chapter mood pins still shape non-silent mixes.
- Resume an interrupted focus timer or an unfinished Practice draft from Library. Explicitly discarding a draft clears its recovery record. A focus checkpoint uses recorded reading time. Seconds since the most recent timer update may be lost. Only one interrupted focus session is retained.
- Settings shows a replacement preview for ZIP and JSON imports. Confirming a restore creates a private local copy of the previous library and its available files. Use Recover previous library to roll back. This copy needs additional storage, is replaced by the next restore and can be removed in Settings. Unattached files cannot be recovered. The session and unfinished draft checkpoints are device-local. Save work before exporting.

### 3.8 · Author’s DNA

Select Author’s DNA under the current book. Pick imported books, saved exercises or text samples, then analyse A and B. Analysis runs locally. The tool estimates quotation share, narrative share, paragraph structure, word diversity, rhythm, sentence length and descriptive language. Expand How the estimates work for the sampling limits. English description cues and punctuation-based approximations are most useful on similar prose samples. Scans require a text layer.

### 4.0 · Writing practice

In Practice → New exercise, open Generate a scene exercise. Select a skill, set a scene, vary the constraint and choose Use prompt. Saved studies can supply your own application idea. The generator uses local templates. After editing and saving a scene again, use Compare revisions to read two versions or edit an earlier version. Each changed save keeps its predecessor. Choose a version for transfer to Writing Studio. The original draft and its revisions have separate identifiers so changes in Studio stay intact. Transfers are manual.

### 4.1 · Book universe

Open Book universe from the library or book details. Add characters and portrait images, locations, story events, factions, science or magic systems, plot threads and mysteries. Enter numeric sequence values or consistently formatted dates for historical ordering in Timeline. Use Link names for character and faction relationships. Tap a map node to focus, then tap again to reset. Set a reveal page or EPUB section on every entry. Later entries and their relationships stay hidden until you reach that position. Finished books reveal everything. This protects against accidental spoilers in the interface. All records remain in your backups.

### 4.2 · Reader controls

Open Reading appearance → Reading controls. Page retains vertical scrolling within one page or section. Continuous loads adjacent content. Horizontal divides EPUB sections into screens. PDFs keep the original page boundaries, with horizontal swipes between pages. Use the arrows, custom edge taps or swipes. Select Left or Right to group page controls under one thumb. Adjust the guide position and height, set OLED black or choose a background colour. Curl follows reduced motion settings.

Auto-scroll uses pixels per second in vertical mode and seconds per screen in horizontal mode. Read aloud uses the browser speech engine. Voice availability, network use, privacy and pronunciation depend on your device settings. If your phone uses a remote voice, text may be sent to its provider. Speech needs selectable text.

### 4.3 · Smart shelves

Edit a book to set series, reading order and ISBN. Matching titles and authors or ISBNs trigger duplicate warnings. Smart shelves updates collections from the library, ranks wishlist recommendations from your reading and ratings, and keeps manual Backlog ordering separate. Storage estimates include book files, covers, audio, recovery copies and local records. The browser quota spans the whole site.

In Add book or Edit book, expand Find details & covers. Search sends the ISBN or title to [Open Library](https://openlibrary.org/). Automatic lookup is opt-in for that form. Review the edition before applying a result. A suggested page count can differ from your edition. Cover only leaves your metadata unchanged. If the service is unavailable, add the details and cover manually.

## Immersive reading in 2.9 through 3.5

Before upgrading, choose Settings → Save full backup. Retain this private archive outside the repository. The release ZIP contains the compiled app and source, with no personal data. Do not restore a release ZIP in Folio.

Open **Reading atmosphere** below the current book or tap the orbit icon inside the reader. Select the book and use **Apply to book** to keep the setup. **Start focus** also saves the setup and starts a timed session. Use the close button to leave without applying changes. Named mixes, recording imports, deletions and master volume changes take effect immediately.

### Scenes and moods

- **2.9** brings ten environments, each with an illustrated preview. Try Rainy Café, Interstellar Voyage or Scientist’s Laboratory. Use Listen to preview the sounds. Choose Light, Dark or Auto. Intensity controls visual effects independently of the volume. Use standard returns to the ordinary appearance controls and clears the mood on the current page. Other saved pins remain available.
- **3.1** adds animated rain, snow, stars, embers, drifting particles, reflections and other edge effects. The Focus tab has an optional page-turn sound and four performance modes. Balanced targets 30 fps, Cinematic targets 60 fps, Battery saver draws a still image and Reduced motion also disables page transitions. The system motion setting and the general Reduce motion option take priority. Actual frame rates depend on the device.
- **3.2** adds eight moods. Select a mood for the whole book or pin it to the current PDF page or EPUB section. Page pins override the general mood and return as you navigate. Remove them from Saved moods. Auto lighting uses the local time, with morning at 06:00, afternoon at 12:00, evening at 17:00 and night at 20:00. Page and section references depend on the edition.

### Sound mixer in 3.0

Open the music note for global playback, music imports, playlists, crossfade duration and sleep timer. Use the Mix tab to configure the ambience for one book. Toggle multiple sounds, set independent levels and use Add ambience for a local loop. Adjusting a layer creates a custom mix for the book. Save a name to reuse the mix elsewhere. A mood blends its own sounds into the base mix. Silent ambience overrides all layers without muting your own music. Use the same phone audio file as either a song or ambience by adding it to the corresponding control.

Built-in ambience is synthesised locally, including stylised crowd murmur and machinery. No bundled music or streaming account is required. Song transitions overlap where track length permits. The sleep timer fades songs and ambience during the final 20 seconds. Mobile browsers may restrict autoplay, volume, background playback, sleep timing or codecs. Tap Play if needed. Imported recordings and songs use browser storage and are included in full backups. Keep your originals.

### Focus sessions in 3.3

Choose a duration or an open-ended session, a playlist, an objective and a technique in Focus. An optional ruler and wake lock are available. Tap a page to return to the controls. The pen beside the timer opens a study directly. The countdown measures active, visible reading time and pauses when reading tools are open. A check mark signals the target. Tap End to finish when ready.

The recap counts distinct PDF pages or EPUB sections visited, studies saved, techniques recorded, XP and streak. These measures describe activity. They cannot tell how much of a page you read. For paper books keep Folio visible, enter your last page and choose Save and finish. The timer stops while the app is closed. Resume it from Library. Wake lock needs a supported browser and can be revoked by the device.

### Immersion lab in 3.4

Select a passage or add a reader note. Expand Immersion lab, tag senses and answer the five optional craft questions. Save the entry. Go to Reading tools → Saved or the Notebook laboratory. Search by sense, response or passage. Sensory challenge opens a 200-word exercise about the eleven-second experiment in Legends of Science. Try a different writing environment and repeat the exercise to compare your drafts. A saved exercise can be transferred to Writing Studio using the existing flow. The transfer omits the source passage.

### Environment rewards in 3.5

Reading journey → Rewards → Reward environments shows the six additional unlocks. Ancient Library requires 300 minutes, Wizard’s Tower three finished fantasy books, Quantum Laboratory ten distinct analyses from science fiction books, Celestial Archives a 30-day reading streak, Master Writer’s Study 50 exercises, and Legendary Observatory rank level 50. Earned unlocks are retained. Prior reading and writing records count. The genre-specific analysis reward needs a saved link to a personal book marked Science fiction. Sample books are excluded from genre rewards.

## New in 2.6 through 2.8

Back up your library in Settings before updating. Keep the backup private. This ZIP contains the app and editable React source only.

- **2.6 · Rewards**. Open Reading journey from the rank card on Library, then tap Rewards. Filter the 25 items by type or show just the unlocked ones. Existing achievements count. For example, finishing five personal books labelled Science fiction unlocks Cosmic Observatory. Use the reward here or select Cosmic in Reading appearance. Tap Remove to return to the standard look. Try the new shelves, emblems and titles the same way. Choose a soundscape in Reading music. For one of the eight illustrated cards, tap Reveal prompt and Write a scene. Save your exercise before leaving Practice.
- **2.7 · Personal tips**. The rank card uses local history to suggest a next step. Recap opens the related activity. An ending may inspire a note, and repeated analyses may lead to a practice scene. Revisit early work opens the oldest available saved exercise by credited date, using last edit time to break ties. Notebook drafts also count toward exercise milestones. The sample books are excluded from finishing tips and book rewards.
- **2.8 · Recap**. Choose Week or Month and use the arrows to explore previous periods. Tap a bar or choose a date on the monthly chart. Rings count days with at least one reading minute or an increase in written words, out of the days elapsed. Period XP includes dated records, quest bonuses and completed minutes. Undated XP stays in your lifetime total. For weekly bonuses earned before 2.8, Folio uses the Monday of that week because there is no saved award date.
- **Settings → Tips and celebrations**. Set an optional display name or disable personalised suggestions. Milestones wait until the reader and other dialogs are closed. Sound and vibration start off and depend on device support. Reduce motion disables decorative movement. The app also respects the system motion setting. Soundscapes and personal music have separate controls.

## Reading journey

Tap the rank card under Today’s reading. Your library, practice and reading records from 2.0 count automatically. The new levels have different thresholds, so your level number may change. The upgrade credits existing studies at their previous value or higher. Folio cannot reconstruct records removed before this upgrade. Previously undated achievements show their first recognition date. Reading history comes from recorded minutes and dates. Existing dated exercises use their last saved day for writing history.

- **Ranks and XP** opens the nine-rank ladder. The progress bar shows the next of 50 levels. Reading earns one XP per recorded minute. A vocabulary word or study earns 5, a notebook note 10, an analysis 20, an author comparison 30, a written exercise 50, an application 75 and a finished personal book 150. Include a passage and an explanation for notebook analysis, or fill Analysis on a study. Planned manuscript entries earn application credit once marked Applied or Revised. Each milestone pays once per saved entry. Deleting or editing the entry keeps its earned credit. Re-creating a deleted item creates a new entry.
- **Quests** offers Light, Balanced, Dedicated and Author. Choose a target independently of the daily reading goal. Tap an unfinished quest to begin. Completing all daily quests adds 75 XP. Each weekly challenge adds 100 XP. Changing intensity keeps earned rewards. Days follow local time and weeks start on Monday.
- **Badges** includes 86 achievements in five rarity tiers. Search by goal, filter by category, rarity or status and check earned dates.
- **Streaks** has separate reading and writing histories. Read at least a minute or increase the word count of a saved exercise or notebook draft. Only words above the previous high count are added. Every seven active days earn one automatic freeze per activity, up to two in reserve. Schedule up to six rest days a week starting today. Rest days and freezes can bridge gaps without increasing the active-day count. Weekly consistency measures completed scheduled days through today. Tap a heatmap square to inspect a day.
- **Skills** shows nine areas of craft. Record a study or note, analyse it, write an exercise, apply the technique and reflect on a revision. Each stage adds two levels. The chart reflects logged practice. Your evaluation of the writing belongs in your revision notes.

## Reading and writing

- Use Add book to import an unprotected EPUB or PDF. In Edit book, upload a cover or choose an illustrated cover. Folio tries the embedded EPUB cover or first PDF page. Use comma-separated collection names to put one book on several shelves. A wishlist entry only needs a title.
- In the reader, open the pen for contents, search, saved entries, notes, bookmarks and vocabulary. Long press to select text and choose Highlight or look up. Use Observation, Analysis and Application to connect a passage to your writing. Notebook opens the writer’s laboratory across books.
- Colour categories are yellow for worldbuilding, blue for dialogue, green for character development, red for action and combat, purple for foreshadowing orange for science and magic, teal for pacing, tan for description and pink for voice.
- PDFs use page numbers. Text selection and search need a readable text layer. Image-only scans still support bookmarks and typed notes. EPUBs use spine sections and paragraph anchors. Fixed-layout books, complex typography and interactive content may look different. Keep the same edition for accurate highlight locations. Use a current browser with CSS Custom Highlight support to see colours in the text.
- Dictionary lookup is optional. It sends the entered term to dictionaryapi.dev over the internet. Saved vocabulary and personal definitions work offline.
- Use the sliders for reading preferences. Auto switches between Paper and Night at 07:00 and 19:00 local time. EPUBs support six fonts, three margins and three line heights. Reduced motion turns off animation.
- Tap Today’s reading for a daily target and manual logging. The timer counts visible reader time, including idle time. Tap the level card for badges, weekly challenges, monthly and annual targets and the calendar. Only dated completions count toward period targets. Add a finish date in Edit book for older completions.
- Tap the music note for soundscapes and local audio. Create a playlist and choose songs. Inside a book, select a playlist and tap Use for to associate it. Playback needs a user gesture. The timer stops both soundscapes and music. Device power saving may delay it or interrupt background playback.

## Creative writing in 2.0

In Practice, open Exercises, Compare, Techniques or Manuscript. Quick practice and the original notebook are still available. Save each entry before leaving it. Folio links saved work to its sources. Removing a source makes the passage unavailable in linked exercises, while your own saved writing stays.

- Open a saved study in the reader or Notebook and tap Create exercise. Adapt the prompt, write a scene and add a reflection. Or start from a notebook entry or a blank prompt in Practice.
- To compare authors, save one passage or notebook note from each of two different authors under the same technique. Add author names in Edit book. Open Compare to select both passages and record the differences.
- Save the lesson as a reusable technique. Log in manuscript links a technique to your own book, chapter or scene. Mark its progress as Planned, Drafted, Applied or Revised. The applied count includes revisions.
- Open a saved exercise with scene text to transfer it to Legends of Science Writing Studio 2.1. The transfer includes the exercise title, text, prompt and reflection. It excludes source passages. Transfer is a one-time copy. Later edits are independent. Duplicate transfers of the same saved version are blocked.
- For direct transfer, open Studio once in the same browser profile on the same origin. Close Studio tabs, then in Folio tap Find Studio on this device. Check the destination, tap Add draft to Studio and open the new draft. The two sites need to share local storage. No Studio update is needed.
- For separate devices or browser storage, export a fresh Studio 2.1 JSON backup. Choose that backup inside the saved Folio exercise and download the merged copy. Restore the copy in Studio Settings. This replaces the workspace from that backup, so keep the original file and avoid editing Studio between export and restore. Keep both files private.

## Backups

Settings → Save full backup creates a private ZIP with local books, covers, music, playlists, goals, preferences, reading positions, notes, studies and writing entries. The ZIP and lightweight JSON both save progress, badges, skill history, selected rewards, feedback preferences, sensory responses, environment assignments, mood pins and mix settings. Folio 1.9, 2.0, 2.5, 2.8 and 3.5 backups are also accepted. Restoring an older full backup replaces entries created since that backup. Restore it through Settings in Folio. A confirmed restore replaces the current library and music. Keep other tabs closed. The separate lightweight JSON backup excludes media. Reattach original files on a new device when using JSON.

Backups are unencrypted. Keep them outside the public repository. There is no account or cloud sync. Other pages on the same origin can access browser storage. Very large libraries may require extra free space and memory to back up or restore. Keep the original media.

## Development

With Node 24 run npm ci, npm run build and npm test. The editable project is in src/. The production build regenerates docs/ and copies the release to the root. Serve docs/ from localhost to test the service worker.
