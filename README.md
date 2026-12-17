# crochet-calculator
Site for figuring out what you can create based on the yarn you have available

## Striped blanket MVP

Use Node.js 24 and npm. Install with `npm ci`, then run `npm run dev`. Run `npm test` for calculator checks and `npm run build` for strict TypeScript checking and a static React production build in `dist/`. After building, run `npx playwright install chromium` and `npm run test:browser` for desktop and mobile acceptance tests. Set `CHROMIUM_PATH` to use an existing Chromium executable instead.

Everything runs in the browser. The current design is saved on this origin in local storage. Download the instructions before replacing a project or clearing browser data.

### Sizing assumptions

Both colours use the same gauge. Divide swatch mass by stitch count times row count for grams per stitch. Reduce each colour's available mass by its own safety margin. Estimate a uniform border using the difference between finished and body areas at the swatch's grams per square centimetre.

Round preferred body width to the nearest whole stitch. For a ratio, consider each whole body row count with the closest whole stitch count to the requested physical ratio. Both dimensions grow monotonically, so binary search finds the largest feasible row count. A design must contain at least one row of each colour. At a fixed width, checking a row count requires enough capacity for each colour and enough combined whole rows after reserving border yarn. Round only for display.

Manual edits preserve stripe order and counts. Regenerate explicitly to fill available capacity again.
