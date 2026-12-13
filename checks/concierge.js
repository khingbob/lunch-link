// Run with playwright-cli run-code --filename=checks/concierge.js in a fresh session.
async page => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        const transcript = this.lang === "de-DE" ? "Morgen um 13 Uhr" : "Tomorrow at one";
        setTimeout(() => this.onresult?.({ results: [[{ transcript }]] }), 450);
      }
      abort() {}
    };
  });
  await page.route("**/api/concierge", route => route.fulfill({ status: 204 }));
  await page.goto("http://127.0.0.1:5200/");
  const main = page.getByRole("main");
  const button = (name, root = main) => root.getByRole("button", { name, exact: true });
  const click = async name => button(name).click({ timeout: 5000 });
  await click("Continue as a demo student");
  await click("Lunch concierge");
  await main.getByLabel("Speech language").selectOption("de-DE");
  await click("Speak");
  await main.getByText("Listening…").waitFor();
  await main.getByText("Finding your table…").waitFor();
  await main.getByText("Local match").waitFor();
  await click("Edit request");
  const request = main.getByRole("textbox", { name: "Lunch request" });
  if (await request.inputValue() !== "Morgen um 13 Uhr") throw Error("Unexpected speech transcript");
  await request.fill("I have 40 minutes");
  await click("Find my lunch");
  await main.getByText(/Lunch takes 45 minutes/).waitFor();
  await click("Ask again");
  await click("A quiet lunch at 12:30");
  await click("Find my lunch");
  await main.getByText("Local match").waitFor();
  if (await main.evaluate(el => el.scrollWidth > el.clientWidth + 1)) throw Error("Concierge overflows");
  await click("View lunch");
  await button("Join lunch", page.getByRole("dialog")).waitFor();
  return "Passed German dictation, editing, duration, local search and preview without booking";
}
