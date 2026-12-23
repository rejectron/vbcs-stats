# Bloc-Notes

*The block, and the notepad: the app that replaces the paper scoresheet. First published as “VBCS Stats”.*

Volleyball match tracking for coaches, on a tablet: every rally is attributed to a
player, and the statistics, the court map and a PDF report are ready when the match
ends. It works with no network at all, and a match can be exported for the other coach.

Made for the Volleyball Club Sierre. The interface is in French and English.

**Open the app:** https://rejectron.github.io/vbcs-stats/
(on an iPad: Share, then "Add to Home Screen")

## How it is built

Plain HTML, CSS and JavaScript modules: no build step, no dependencies, no server.
The data stays in the browser of the device; nothing is sent anywhere.

```
python3 -m http.server 5183        # then open http://localhost:5183
node --test                        # unit tests
python3 tools/update_sw.py         # after changing any app file: refresh the offline file list
PLAYWRIGHT=/path/to/playwright/index.mjs node tools/guide_shots.mjs   # after changing a screen shown in the guide: retake its pictures
```

## Licence

Designed and developed by Davide Calvaresi.

- **Code** (HTML, CSS, JavaScript, tests, tools): [MIT](LICENSE).
- **Texts and visuals** of the app (wording, icons, drawings, screen designs):
  [Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
- **Not covered:** the club logo in `icons/` belongs to the Volleyball Club Sierre.
  The app icons contain it too. Replace them if you reuse the app for another club.
