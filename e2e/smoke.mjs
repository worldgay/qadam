// End-to-end smoke test in real Chrome: voice recording (fake mic), prompt escalation, offline reload.
// Usage: node e2e/smoke.mjs [baseUrl]   (default: production)
import { chromium } from "playwright-core";

const BASE = process.argv[2] || "https://qadam-red.vercel.app";
const ok = (cond, msg) => {
  if (!cond) throw new Error("FAIL: " + msg);
  console.log("ok -", msg);
};

const noOverflow = async (page, name) =>
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no horizontal overflow: " + name);

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["microphone"] });
const page = await context.newPage();
page.on("dialog", (d) => d.accept());
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

try {
  await page.clock.install();
  await page.goto(BASE);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.getByRole("button", { name: "Демо-данные" }).click();

  await noOverflow(page, "home");

  // Parent: record mom's voice for the first step.
  await page.getByText("Родитель", { exact: true }).click();
  await page.getByRole("button", { name: "Записать голос" }).first().click();
  await page.clock.runFor(1500);
  await page.getByRole("button", { name: "Стоп" }).click();
  await page.getByRole("button", { name: "Прослушать" }).first().waitFor();
  const audioKeys = await page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open("qadam");
        r.onsuccess = () => {
          const q = r.result.transaction("audio").objectStore("audio").getAllKeys();
          q.onsuccess = () => res(q.result);
        };
      }),
  );
  ok(audioKeys.includes("teeth-1"), "voice recording saved on device for step teeth-1");
  await noOverflow(page, "builder");
  await page.getByRole("button", { name: "Назад" }).click();

  // Child: stuck for 31 s -> prompt escalates to level 3 (animation ring).
  await page.getByText("Ребёнок", { exact: true }).click();
  ok(await page.getByText("Возьми щётку").isVisible(), "child mode shows first step");
  ok((await page.locator(".nudge").count()) === 0, "level below 3 at start");
  await page.clock.runFor(31_000);
  await page.locator(".nudge").waitFor({ timeout: 3000 });
  ok(true, "prompt escalated to level 3 after 30 s stuck");
  await page.getByRole("button", { name: /Готово/ }).click({ force: true });
  await page.clock.runFor(1500);
  ok(await page.getByText("Выдави пасту").isVisible(), "moved to next step after «Готово»");

  // Offline: reload without network, app still opens and keeps data.
  await page.clock.resume();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("heading", { name: /Qadam/ }).waitFor({ timeout: 10000 });
  ok(true, "app opens offline after reload");
  await page.getByText("Прогресс", { exact: true }).click();
  ok(await page.getByText(/шагов сам/).first().isVisible(), "report available offline");
  await noOverflow(page, "report");
  await page.getByRole("button", { name: "Назад" }).click();
  await page.getByText("Специалист", { exact: true }).click();
  await noOverflow(page, "specialist");
  await page.getByRole("button", { name: "Назад" }).click();
  await page.getByText("Ребёнок", { exact: true }).click();
  ok(await page.getByRole("button", { name: /Готово/ }).isVisible(), "child mode works offline");

  ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.join("; ") : ""));
  console.log("ALL PASSED");
} finally {
  await browser.close();
}
