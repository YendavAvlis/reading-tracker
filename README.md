# Folio 2.8

Folio is a mobile React reading journal for studying fantasy and science fiction. Version 2.8 adds unlockable rewards, personalised prompts and reading recaps.

## Publishing on GitHub Pages

Extract the release ZIP and place its contents in the root of the reading-tracker repository on main. Keep index.html, app.webmanifest and sw.js at that level alongside assets/ and decoders/. Commit the files together. Use the existing Pages setting for main and / (root). No build step or Actions workflow is needed.

Open the same site in the same Chrome profile. Once online, close and reopen the app to refresh the cached version. Look for Folio · 2.8 in Settings and wait for offline readiness before disconnecting. Do not clear site data to update. Existing files, music, reading time, notes and progress stay in the same browser at the same site path.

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
- Colour categories are yellow for worldbuilding, blue for dialogue, green for character development, red for action and combat, purple for foreshadowing and orange for science and magic.
- PDFs use page numbers. Text selection and search need a readable text layer. Image-only scans still support bookmarks and typed notes. EPUBs use spine sections and save approximate scroll position. Fixed-layout books, complex typography and interactive content may look different. Keep the same edition for accurate highlight locations. Use a current browser with CSS Custom Highlight support to see colours in the text.
- Dictionary lookup is optional. It sends the entered term to dictionaryapi.dev over the internet. Saved vocabulary and personal definitions work offline.
- Use the sliders for reading preferences. Auto switches between Paper and Night at 07:00 and 19:00 local time. EPUBs support six fonts, three margins and three line heights. Reduced motion turns off animation.
- Tap Today’s reading for a daily target and manual logging. The timer counts visible reader time, including idle time. Tap the level card for badges, weekly challenges, monthly and annual targets and the calendar. Only dated completions count toward period targets. Add a finish date in Edit book for older completions.
- Tap the music note for soundscapes and local audio. Create a playlist and choose songs. Inside a book, select a playlist and tap Use for to associate it. Playback needs a user gesture. The timer stops both soundscapes and music. Device power saving may delay it or interrupt background playback.

## Creative writing in 2.0

In Practice, open Exercises, Compare, Techniques or Manuscript. Quick practice and the original notebook are still available. Save each entry before leaving it. Folio links saved work to its sources. Removing a source makes the passage unavailable in linked exercises, while your own saved writing stays.

- Open a saved study in the reader or Notebook and tap Create exercise. Adapt the prompt, write a scene and add a reflection. Or start from a notebook entry or a blank prompt in Practice.
- To compare authors, save one passage or notebook note from each of two different authors under the same technique. Add author names in Edit book. Open Compare to select both passages and record the differences.
- Save the lesson as a reusable technique. Log in manuscript links a technique to your own book, chapter or scene. Mark its progress as Planned, Drafted, Applied or Revised. The applied count includes revisions.
- Open a saved exercise with scene text to transfer it to Legends of Science Writing Studio 2.1. The transfer includes the exercise title, text, prompt and reflection. It excludes source passages. Transfer is a one-time copy. Later edits are independent. Duplicate transfers of the same exercise are blocked.
- For direct transfer, open Studio once in the same browser profile on the same origin. Close Studio tabs, then in Folio tap Find Studio on this device. Check the destination, tap Add draft to Studio and open the new draft. The two sites need to share local storage. No Studio update is needed.
- For separate devices or browser storage, export a fresh Studio 2.1 JSON backup. Choose that backup inside the saved Folio exercise and download the merged copy. Restore the copy in Studio Settings. This replaces the workspace from that backup, so keep the original file and avoid editing Studio between export and restore. Keep both files private.

## Backups

Settings → Save full backup creates a private ZIP with local books, covers, music, playlists, goals, preferences, reading positions, notes, studies and writing entries. The ZIP and lightweight JSON both save progress, badges, skill history, selected rewards and feedback preferences. Folio 1.9, 2.0 and 2.5 backups are also accepted. Restoring an older full backup replaces entries created since that backup. Restore it through Settings in Folio. A confirmed restore replaces the current library and music. Keep other tabs closed. The separate lightweight JSON backup excludes media. Reattach original files on a new device when using JSON.

Backups are unencrypted. Keep them outside the public repository. There is no account or cloud sync. Other pages on the same origin can access browser storage. Very large libraries may require extra free space and memory to back up or restore. Keep the original media.

## Development

With Node 24 run npm ci, npm run build and npm test. The editable project is in src/. The production build regenerates docs/ and copies the release to the root. Serve docs/ from localhost to test the service worker.
