import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => {
    window.__voicePlayback = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const event = {
        wav: this.src.startsWith("data:audio/wav;base64,"),
        playing: false,
        duration: 0,
      };
      window.__voicePlayback.push(event);
      this.addEventListener(
        "playing",
        () => {
          event.playing = true;
          event.duration = this.duration;
        },
        { once: true },
      );
      return play.apply(this, arguments);
    };
    const say = speechSynthesis.speak.bind(speechSynthesis);
    window.__deviceSpeech = 0;
    speechSynthesis.speak = function (text) {
      window.__deviceSpeech++;
      return say(text);
    };
  });
  const page = await context.newPage(),
    errors = [],
    requests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (req) => {
    if (req.url().endsWith("/api/speech")) requests.push(req.postDataJSON());
  });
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
    .fill("Yesterday I go to office. I want to practice speaking simply.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(page.getByText("VEDHA", { exact: true })).toBeVisible({
    timeout: 50000,
  });
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          window.__voicePlayback.some(
            (event) => event.wav && event.playing && event.duration > 0,
          ),
        ),
      { timeout: 25000 },
    )
    .toBe(true);
  expect(requests[0].voice).toBe("Kore");
  expect(
    requests[0].text.split(/\s+/).filter(Boolean).length,
  ).toBeLessThanOrEqual(39);
  expect(await page.evaluate(() => window.__deviceSpeech)).toBe(0);
  console.log(
    "PASS: short real AI answer and decoded female cloud audio playing; no device-voice fallback.",
  );
  await page.screenshot({
    path: "artifacts/screenshots/female-voice-short-reply.png",
    fullPage: true,
  });
  await go("/settings");
  await page.getByRole("checkbox", { name: "Warm", exact: true }).click();
  await page
    .getByRole("button", { name: "Preview Vedha's voice", exact: true })
    .click();
  await expect
    .poll(
      () =>
        page.evaluate(() =>
          window.__voicePlayback.some((event) => event.wav && event.playing),
        ),
      { timeout: 25000 },
    )
    .toBe(true);
  expect(requests.at(-1).voice).toBe("Aoede");
  expect(errors).toEqual([]);
  console.log(
    "PASS: unsaved Warm selection previews Aoede female voice; no runtime errors.",
  );
} finally {
  await browser.close();
}
