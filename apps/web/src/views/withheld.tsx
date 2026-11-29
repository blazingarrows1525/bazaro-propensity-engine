/**
 * Stand-in for every full workspace view in withheld builds: next.config.ts aliases `@/views/<page>` here
 * unless BAZARO_DATA_PUBLICATION is "full", so the chart and table code those views import never enters
 * the public build (F-11). A withheld page returns <WithheldPage> before it reaches its view, so this
 * never renders; if a page ever does reach it, the build fails instead of showing an empty page.
 */
export default function WithheldView(): never {
  throw new Error('A full workspace view was rendered in a withheld build (BAZARO_DATA_PUBLICATION is not "full")');
}
