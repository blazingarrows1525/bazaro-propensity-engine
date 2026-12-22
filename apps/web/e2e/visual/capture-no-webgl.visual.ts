import { test } from "@playwright/test";
import { open, OUT } from "./shared";

/** The landing when the browser offers no WebGL at all (the same switches as e2e/no-webgl.spec.ts). */
test.use({ launchOptions: { args: ["--disable-3d-apis", "--disable-webgl"] } });

test("hero: no-WebGL fallback", async ({ browser }) => {
  const { context, page } = await open(browser, "local", "/", 1440, { touch: false });
  await page.screenshot({ path: `${OUT}/hero-no-webgl-1440.png` });
  await context.close();
});
