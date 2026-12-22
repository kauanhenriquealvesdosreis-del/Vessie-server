import { test, expect } from "@playwright/test";

test.describe("Vessie-Nucleo web smoke (static/GitHub Pages build)", () => {
  test("renders core UI and handles local-daemon-offline state", async ({ page }) => {
    // The app prompts for a local token on load; dismiss to simulate no-token/offline local daemon.
    page.on("dialog", async (dialog) => { await dialog.dismiss(); });
    await page.goto("./");
    await expect(page.getByRole("heading", { name: "Vessie-Nucleo" })).toBeVisible();
    await expect(page.getByText("Nǧcleo local")).toBeVisible();
    await expect(page.getByText("Rede P2P (experimental)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Atualizar status" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Carregar catǭlogo" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Conectar e enviar" })).toBeVisible();
    // Status should degrade gracefully when local daemon is not available.
    await expect(page.locator("#status")).toContainText(/Nǧcleo|Verificando/);
  });

  test("emulates chat/message input interaction without third-party apps", async ({ page }) => {
    page.on("dialog", async (dialog) => { await dialog.dismiss(); });
    await page.goto("./");
    const input = page.locator("#message");
    await input.fill("hello from github-actions smoke test");
    await expect(input).toHaveValue("hello from github-actions smoke test");
    await page.getByRole("button", { name: "Conectar e enviar" }).click();
    // We don't assert external network success; only that UI responds.
    await expect(page.locator("#p2p")).not.toHaveText("", { timeout: 15000 });
  });

  test("runs in separate browser contexts (isolated sessions)", async ({ browser }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();
    for (const p of [pageA, pageB]) p.on("dialog", async (d) => { await d.dismiss(); });
    await Promise.all([pageA.goto("./"), pageB.goto("./")]);
    await pageA.locator("#message").fill("session-A");
    await pageB.locator("#message").fill("session-B");
    await expect(pageA.locator("#message")).toHaveValue("session-A");
    await expect(pageB.locator("#message")).toHaveValue("session-B");
    await contextA.close();
    await contextB.close();
  });
});
