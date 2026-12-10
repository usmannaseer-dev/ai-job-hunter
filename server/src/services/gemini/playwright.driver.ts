export interface BrowserDriver {
  goto(url: string): Promise<void>;
  click(selector: string): Promise<void>;
  type(selector: string, value: string): Promise<void>;
  screenshot(): Promise<Buffer>;
  getSummary(): Promise<string>;
  close(): Promise<void>;
}

interface PlaywrightBrowserLike {
  newPage(): Promise<{
    goto(url: string, opts?: { waitUntil?: string }): Promise<unknown>;
    click(selector: string): Promise<void>;
    fill(selector: string, value: string): Promise<void>;
    screenshot(): Promise<Buffer>;
    title(): Promise<string>;
  }>;
  close(): Promise<void>;
}

export async function createPlaywrightDriver(): Promise<BrowserDriver> {
  const pkg = "playwright";
  const mod = (await import(pkg)) as {
    chromium: { launch(opts: { headless: boolean }): Promise<PlaywrightBrowserLike> };
  };
  const browser = await mod.chromium.launch({ headless: true });
  const page = await browser.newPage();

  return {
    goto: async (url) => {
      await page.goto(url, { waitUntil: "domcontentloaded" });
    },
    click: async (selector) => page.click(selector),
    type: async (selector, value) => page.fill(selector, value),
    screenshot: async () => page.screenshot(),
    getSummary: async () => page.title(),
    close: async () => browser.close(),
  };
}
