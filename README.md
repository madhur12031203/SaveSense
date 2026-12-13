# SaveSense

SaveSense turns saved web pages, notes, screenshots, and PDFs into a searchable personal library. Its Chrome extension captures the current page and readable text in one click. In the local app, saved material can also become a checklist, a task, or a reminder linked to its source.

| Capability | Local app | Cloud beta |
| --- | --- | --- |
| Storage | SQLite on your PC | Supabase Postgres and private file storage |
| Sign-in | Optional private-library beta | Supabase email and password |
| Chrome capture | Toolbar button or Alt+Shift+S | Toolbar button or Alt+Shift+S after signing in to the extension |
| Library | Search, tags, favorites, collections, and attachment OCR | Save, edit, and search items, plus download private attachments |
| Follow-through | Cited Ask, tasks, checklists, reminders, and calendar export | Planned |

For a quick start on Windows, run `python server.py --open` with Python 3.10 or newer. The library normally opens at [http://127.0.0.1:8765/](http://127.0.0.1:8765/).

## Supabase cloud beta

The cloud build uses Supabase email/password accounts, an owner-scoped Postgres library, and a private attachment bucket. The cloud website supports saving and editing links, notes, screenshots and PDFs, searching saved text, and downloading private attachments. The separately packaged **Save to SaveSense Cloud** extension saves the current page and readable text with a click or **Alt+Shift+S**. Sign in once to the extension using the same account as the website. Existing local libraries remain in SQLite. OCR, Ask, collections, tasks, reminders and ZIP restore currently run in the local app.

Create a Supabase Free project and apply `supabase/migrations/001_private_library.sql` once through its SQL Editor. Keep email confirmation enabled and set the hosted website origin as the Auth Site URL and an allowed redirect. For initial tests, use accounts that can receive the project's Auth emails, or create confirmed test users in the dashboard. Copy the project URL and the **publishable** key from the API Keys page.

Run this from the project folder, substituting the real public values and using a fresh output folder:

```powershell
python build_cloud.py --project-url https://PROJECT.supabase.co --publishable-key sb_publishable_EXAMPLE --website-url https://SITE.example --output dist-cloud
```

Publish `dist-cloud/website` on a static HTTPS host. The build includes a `_headers` file for hosts that support it. Use **Load unpacked** in Chrome to load `dist-cloud/chrome-extension`. It is separate from the existing local extension. Use two test accounts before inviting others and verify that a direct saved-item request and a private attachment from one account are unavailable to the other.

## Run locally

On Windows, double-click **Start SaveSense.cmd** to start the server and open the app in your browser. You can also run `python server.py` from this folder and open the address it prints. SaveSense normally uses [127.0.0.1:8765](http://127.0.0.1:8765) and picks a free port when needed. Use Python 3.10 or newer. Keep the server window open while you use the app. No packages or API keys are needed.

1. Choose **Save item** to add a link, note, screenshot, or PDF. Attachments can be up to 8 MB.
2. Search by title, note, URL, filename, or text recognized inside an attachment. Filter by item type if needed. Matches inside a PDF show the page number.
3. Open a saved item and choose **Draft reminder**. Review the source, edit the title and date, and choose **Approve reminder** to add it to the Reminders view.

The library includes labeled examples to explore. SQLite stores your items, uploaded files, recognized text, and approved reminders in the local `data` directory. The app runs on loopback for one user. Reminders appear in the app.

## Private-library beta on this PC

Run **Start SaveSense Beta.cmd** or `python server.py --beta`, then open [127.0.0.1:8767](http://127.0.0.1:8767/). Create a beta account and sign in. Each account starts with an empty library and its own database under `data/beta/libraries`. The existing local library remains at port 8765. To copy existing saves into a beta account, export a backup from the local library and restore it after signing in.

Reload **Save to SaveSense** in Chrome's extension manager. Right-click its icon and enable **Save to private beta library** once. Sign in on the beta website in that Chrome profile. Clicking the icon or pressing **Alt+Shift+S** then saves into the signed-in account. Turn off the menu option to save to the original local library. Beta reminders appear in the web app. Windows desktop notifications are available in the original local library.

The beta launcher binds to loopback. Public deployment needs HTTPS hosting, a production identity and abuse-prevention setup, and an extension build targeting the hosted address.

## Edit, back up, and restore

Open a saved item and choose **Edit item** to change its title and note. For a link, you can change its URL. For a screenshot or PDF, you can replace the attachment, which queues new OCR. Changing a captured page’s URL clears the text from its old address. Edits keep the item’s collections and reminders.

Use **Backup → Download backup** for a ZIP of saved items, original files, captured page text, recognized text, collections, and reminders. Keep the ZIP private. SaveSense rebuilds the semantic index after restore.

To restore, select the ZIP in **Backup**, choose **Preview backup**, and review the counts. Confirm replacement to restore the library. SaveSense automatically saves the previous library in `data/backups` and offers a download after the restore. The restore accepts SaveSense ZIPs up to 1 GB.

## Collections

Choose **New collection** in the library, or open a saved item and select **Collections** to add it to one or more groups. Save directly into an active collection from the save form or uncheck the collection to save to the library alone.

Select a collection in the library dropdown to browse it or search within it. The scope applies to keyword, OCR, page text, and semantic matches. Choose **Entire library** to search all saved items again. **Manage collection** lets you rename or delete the selected group. Deleting a collection keeps its items in the library.

When you save an item and collections exist, SaveSense checks the draft title, note, attachment filename, or captured web page text for a match. It also considers the collection you are viewing. Review the suggestion before saving, pick another collection, or choose **No collection**. For uploads, OCR runs after the save, so the suggestion uses the attachment name and the details you entered.

## Tags, tasks, and import review

- Open a saved item and choose **Edit tags**. Use **More filters** to narrow the current library or collection by tag, saved date, capture source, or action status. Search also matches tag text.
- Choose **Create task** on a saved item to add a task and checklist. **Tasks** lists both open and completed tasks and links back to their source items. To reopen a task, clear **Task completed** and save.
- In **Reminders**, use **Snooze 1 hour** to move the reminder one hour after its due time or one hour from now if it is overdue. Use **Reopen** to undo completion. **Export calendar** downloads an ICS event for manual import.
- Use **Import inbox** to review pending, failed, or incomplete text extraction. Open a failed attachment to retry OCR. Duplicate groups match equivalent URLs or byte-identical files. Open each original to review it.
- Backups include tags, task checklists, and capture source. Older SaveSense backups still restore.

### Mobile share target

SaveSense includes an installed web app share target for links, text, and one supported screenshot or PDF up to 8 MB. On a compatible browser, sharing opens a prefilled draft for review before saving. This requires installing SaveSense from a secure origin reachable on the phone. The Windows loopback address is only reachable on that PC. The project currently runs locally and does not include a phone-accessible HTTPS deployment or an iOS share extension.

## Deadline suggestions

SaveSense looks for dates near deadline wording such as “due”, “submit by”, or “applications close” in saved titles, notes, and OCR text. Detected deadlines appear under **Reminders → Suggested** and in the source item. A PDF suggestion includes its page number and a link to that page.

Open a suggestion to see the source wording and edit the reminder title, date, and time. The reminder is scheduled only after **Approve reminder**. Use **Dismiss** to clear an irrelevant suggestion. Incomplete dates and ambiguous time zones are flagged during review. Reminders use your device time zone and appear in SaveSense.

### Due notifications

On Windows, SaveSense sends a desktop notification when an approved, unfinished reminder is due. Keep the SaveSense server running. You can close the browser tab. If SaveSense was stopped, it checks for overdue reminders when it starts again. Windows controls whether alerts pop up or go straight to Notification Center.

The notification opens the Reminders view and keeps reminder titles off the lock screen. When the app is open, it also shows the reminder title in an in-app alert. Completed reminders are skipped.

## Save to SaveSense for Chrome

Start SaveSense on this PC at `http://127.0.0.1:8765`. In Chrome, open **Extensions → Manage Extensions**. Turn on **Developer mode**, choose **Load unpacked**, and select the `chrome-extension` folder. If the extension is already installed, choose **Reload** on its card. Pin **Save to SaveSense** in the Chrome toolbar.

Click the icon on a web page or press **Alt+Shift+S** (**Option+Shift+S** on Mac) to save it immediately. Chrome lets you customize the shortcut in **Extensions → Keyboard shortcuts**. A green check confirms the save. Hover over the icon for the save status or any error. An ordinary web page saves its title, URL, and up to 50,000 characters of readable text. If text is unavailable, the extension can still save the link. Open the saved item to add a note or choose collections.

The extension targets the local library on port 8765. If SaveSense starts on a different port because 8765 is occupied, free that port and restart SaveSense. The extension captures the selected page when activated and keeps its snapshot in your local library.

## Attachment search

SaveSense uses the OCR language from your Windows profile to read screenshots and the first 25 pages of each PDF, including scans. It queues both new and existing attachments in the background. Open an item to see its recognized text by page, indexing status, or a retry option if processing fails.

OCR runs locally without extra Python packages or API keys. Clear text in an installed Windows OCR language works best. Keep the server running to finish processing.

## Search by description

Try a natural description, such as “materials for an evening meal.” SaveSense combines word matches with related matches from saved titles, notes, and attachment text. Related results show a source excerpt and, where available, the PDF page.

An existing installation with the model installed works offline. To enable it on a fresh checkout, run `python setup_semantic.py` once with internet access, then restart SaveSense. Setup downloads the [MiniLM model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) and its Windows CPU runtime into `data/semantic`. Queries and saved content stay on the device. Keyword search is available before setup and while saved items are being indexed. The model is designed for English.

## Ask your library

Open **Ask** and enter a question about your saved notes or files. You can also open an item and select **Ask about item** to limit the conversation to that item. Each answer shows a clickable excerpt. For a PDF, the source opens the item with the cited page expanded and an **Open PDF** link to that page. Conversations are kept in the current browser page until you reload it.

Select a collection in **Ask in**, or open a collection and choose **Ask this collection**. Answers and citations use only that collection’s items. Each collection keeps its own conversation while the tab is open. Switch to **Entire library** to ask across all your saves.

Choose **Compare collections** in Ask, select two different collections, and enter one question. SaveSense shows an answer and clickable sources for each collection. A collection with no supporting evidence says so in its own answer card. Follow-up questions keep each collection’s context.

The English question-answering model selects an answer directly from saved text. If it cannot find a clear answer, SaveSense shows relevant excerpts when available. Upload a PDF or screenshot and wait for OCR before asking about its contents. Saved links contribute their title and notes.

On a fresh checkout, run `python setup_chat.py` once with internet access, then restart SaveSense. This installs semantic search and the [ONNX TinyRoBERTa question-answering model](https://huggingface.co/onnx-community/tinyroberta-squad2-ONNX), a CC BY 4.0 export of [deepset’s reader](https://huggingface.co/deepset/tinyroberta-squad2). Questions, excerpts, and model inference stay on the device.
