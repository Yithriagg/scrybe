# Importing a guide into Scrybe

_Version française : [README.md](README.md)._

Scrybe recommends summoner spells, runes, a build and tips from **rules**. A guide found elsewhere (PDF, website, video, notes) can be turned into rules, then imported into the app.

The easiest way is through the app: Help tab, "Convert a guide with an AI". One button copies all the texts below at once.

The steps:

1. **Convert the guide outside the app**, with the AI of your choice. Give it:
   - the guide (text, PDF, transcript…);
   - [`PROMPT.en.md`](PROMPT.en.md), the text to give it as is;
   - [`FORMAT.en.md`](FORMAT.en.md), the description of the format;
   - [`pack.schema.json`](pack.schema.json), the schema used to check the file;
   - [`example-guide.en.json`](example-guide.en.json), a small complete example.
2. **Read the resulting file**, at least the points marked for review (`review`).
3. **Import it**: _Settings → Guides & packs → Import_. The app checks everything, shows you a report and a preview, and changes nothing before you confirm. A backup is made just before.

The same format is used to **share your rules**: _Settings → Guides & packs → Export my rules_.

A pack is a **data-only** file: it contains no code, and the app never follows a link it may contain.

Respect the authors' work: a converted guide is still their content. Keep it for yourself, or ask for their permission before sharing it.
