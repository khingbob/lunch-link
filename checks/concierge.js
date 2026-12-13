// Run with playwright-cli run-code --filename=checks/concierge.js in a fresh session.
async page => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        const transcript = this.lang === "de-DE" ? "Morgen um 13 Uhr" : "Tomorrow at one";
        setTimeout(() => this.onresult?.({ results: [[{ transcript }]] }), 50);
      }
      abort() {}
    };
  });
  await page.route("**/api/concierge", route => route.fulfill({ status: 204 }));
  await page.goto("http://127.0.0.1:5200/");
  const dialog = page.getByRole("dialog");
  const button = (name, root = dialog) => root.getByRole("button", { name, exact: true });
  const click = async (name, root) => button(name, root).click({ timeout: 5000 });
  await click("Continue as a demo student", page);
  await click("Skip setup", page);
  await click("Explore lunches", page);
  await click("Lunch concierge");
  await dialog.getByLabel("Speech language").selectOption("de-DE");
  await click("Speak");
  const request = dialog.getByRole("textbox", { name: "Lunch request" });
  await page.waitForFunction(() => document.querySelector('[aria-label="Lunch request"]')?.value === "Morgen um 13 Uhr");
  await request.fill("I have 40 minutes");
  await click("Find my lunch");
  await dialog.getByText("Finding your table…").waitFor();
  await dialog.getByText(/Lunch takes 45 minutes/).waitFor();
  await click("Ask again");
  await click("A quiet lunch at 12:30");
  await click("Find my lunch");
  await dialog.getByText("Local match").waitFor();
  if (await dialog.evaluate(el => el.scrollWidth > el.clientWidth + 1)) throw Error("Dialog overflows");
  await click("View lunch");
  await button("Join lunch").waitFor();
  return "Passed German dictation, editing, duration, local search and preview without booking";
}
