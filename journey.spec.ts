import { test, expect } from "@playwright/test";
test("design, export, overspend and resume", async ({ page }) => {
  const click = (a: string) => page.locator("[data-act=" + a + "]").click();
  const field = (k: string) => page.locator("[data-key=" + k + "]");
  const fits = async () =>
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  await page.goto("/");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await fits();
  await expect(page.locator("[data-act=resume]")).toHaveCount(0);
  await click("start");
  await page.locator("form .primary").click();
  await expect(page.locator("[aria-invalid=true]")).toHaveCount(3);
  await page.fill("#projectName", "Sea breeze");
  await page.fill("#color0", "Black");
  await expect(page.locator("dialog")).toHaveCount(0);
  await click("pick0");
  await page.getByText("Custom colour").click();
  await page.fill("#hex", "#000000");
  await expect(page.locator("#hex")).toHaveValue("#000000");
  await fits();
  await click("done");
  for (const [k, v] of Object.entries({
    a: 200,
    b: 0.01,
    w: 10,
    h: 10,
    st: 10,
    rows: 10,
    g: 5,
  }))
    await field(k).fill(String(v));
  await page.locator("form .primary").click();
  await expect(page.getByRole("alert")).toContainText("No feasible");
  await field("b").fill("100");
  await page.locator("form .primary").click();
  await expect(field("x")).toHaveValue("3");
  await expect(field("y")).toHaveValue("4");
  await page.locator("select").first().selectOption("width");
  await field("width").fill("80");
  await click("regen");
  await expect(page.locator("#summary")).toContainText("67 rows");
  await fits();
  await click("review");
  await fits();
  await click("copy");
  await expect(page.getByText("Copied!")).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Black");
  const download = page.waitForEvent("download");
  await click("download");
  const stream = await (await download).createReadStream();
  let contents = "";
  for await (const chunk of stream) contents += chunk;
  expect(contents).toEqual(text);
  await click("back");
  await field("width").fill("200");
  await click("review");
  await expect(page.getByText(/Short by/)).toHaveCount(2);
  for (const act of ["copy", "download"])
    await expect(page.locator("[data-act=" + act + "]")).toBeDisabled();
  await page.reload();
  await click("start");
  await click("close");
  await click("resume");
  await expect(field("width")).toHaveValue("200");
  await click("add");
  await click("up8");
  await click("remove7");
  await page.check("#border");
  await click("regen");
  await click("review");
  await expect(page.locator("article")).toContainText("border measures 1 cm");
  await expect(page.locator("[data-act=copy]")).toBeEnabled();
});

test("ratio sizing and recovery from invalid saved edits", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("blanket.v1", "broken"));
  await page.reload();
  await page.getByText("Striped rectangle").click();
  await page.fill("#projectName", "Sunset");
  const field = (k: string) => page.locator("[data-key=" + k + "]");
  for (const [k, v] of Object.entries({
    a: 90,
    b: 110,
  }))
    await field(k).fill(String(v));
  await page.locator("form .primary").click();
  await expect(page.getByText(/estimated gauge/)).toBeVisible();
  await field("x").fill("4");
  await field("y").fill("3");
  await page.locator("[data-act=regen]").click();
  await expect(page.locator("#summary")).toContainText("68 stitches × 51 rows");
  await field("r0").fill("");
  await page.reload();
  await page.getByText("Resume project").click();
  await expect(field("r0")).toHaveValue("");
  await page.getByText("Review pattern").click();
  await expect(page.locator("[data-act=download]")).toBeDisabled();
  await page.getByText("← Designer").click();
  await field("r0").fill("1");
  await expect(page.locator("#summary")).toContainText("Within yarn budget");
});

test("project name, presets and optional gauge", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-act=start]").click();
  await expect(page.getByText(/safety margin/i)).toHaveCount(0);
  await page.locator("[data-act=pick0]").click();
  await page.getByRole("button", { name: "Rose", exact: true }).click();
  await expect(page.locator("#color0")).toHaveValue("Rose");
  for (const key of ["a", "b", "w"])
    await page.locator("[data-key=" + key + "]").fill("50");
  await page.locator("form .primary").click();
  await expect(page.getByText("Enter a project name.")).toBeVisible();
  await page.fill("#projectName", "Summer");
  await page.locator("form .primary").click();
  await expect(page.locator("[data-key=h]")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.locator("[data-key=w]").fill("");
  await page.locator("form .primary").click();
  await expect(page.getByText(/10% of each yarn/)).toBeVisible();
  await page.reload();
  await expect(page.locator("main > section").first()).toContainText("Summer");
});
