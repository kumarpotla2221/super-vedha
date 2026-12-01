import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  async function go(url) {
    await page.goto("http://localhost:8081" + url, {
      waitUntil: "networkidle",
    });
  }
  await go("/");
  await page.getByRole("button", { name: "Get Started", exact: true }).click();
  await page.getByLabel("What should Vedha call you?").fill("Test learner");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Begin my journey", exact: true })
    .click();
  await page.waitForTimeout(500);
  await go("/conversation/session?mode=Free%20Talk&topic=My%20morning");
  await page
    .getByLabel("Your message to Vedha")
    .fill("Good morning, Vedha. I want to practice talking about my morning.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(page.getByText("VEDHA", { exact: true })).toBeVisible({
    timeout: 50000,
  });
  const paired = await page.evaluate(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem("vedha.connection"));
      return value.url === "http://localhost:8787" && value.token.length >= 16;
    } catch {
      return false;
    }
  });
  expect(paired).toBe(true);
  console.log(
    "PASS: fresh browser auto-paired and received a real Gemini reply.",
  );
  await page.screenshot({
    path: "artifacts/screenshots/browser-autopaired.png",
    fullPage: true,
  });
  await go("/settings/connection");
  await page
    .getByRole("button", { name: "Connect this PC automatically", exact: true })
    .click();
  await expect(
    page.getByText(
      "Device paired. Your backend is ready for an AI conversation.",
      { exact: true },
    ),
  ).toBeVisible();
  console.log("PASS: reconnect button verified the real backend.");
  expect(errors).toEqual([]);
  console.log("PASS: no browser runtime errors.");
} finally {
  await browser.close();
}
