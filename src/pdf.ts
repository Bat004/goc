import type { AddressInfo } from 'node:net';
import type { Browser } from 'playwright';
import { createStaticServer } from './server.ts';

export interface PdfRenderer {
  /**
   * Imprime `html` en PDF A4. Le document est servi à l'adresse du site construit dans `root`,
   * pour que la feuille de styles et les polices se chargent comme sur le site.
   */
  render(options: { root: string; basePath: string; html: string; footer: string; footerColor?: string }): Promise<Buffer>;
  close(): Promise<void>;
}

const escape = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Chromium sans interface (Playwright), lancé à la première demande puis réutilisé par le serveur de dev. */
export function createPdfRenderer(): PdfRenderer {
  let browser: Browser | undefined;
  return {
    async render({ root, basePath, html, footer, footerColor = '#5E5670' }) {
      if (!browser) {
        const { chromium } = await import('playwright');
        browser = await chromium.launch();
      }
      const server = createStaticServer(root, basePath);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      const page = await browser.newPage();
      try {
        const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}${basePath}__whitepaper.html`;
        await page.route(url, (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }));
        await page.goto(url, { waitUntil: 'networkidle' });
        await page.evaluate('document.fonts.ready');
        return await page.pdf({
          preferCSSPageSize: true,
          printBackground: true,
          // Signets (plan du document) et PDF balisé, mieux restitué par les lecteurs d'écran.
          outline: true,
          tagged: true,
          displayHeaderFooter: true,
          headerTemplate: '<span></span>',
          footerTemplate: `<div style="width:100%;margin:0 15mm;display:flex;justify-content:space-between;font:8px system-ui,sans-serif;color:${footerColor}"><span>${escape(footer)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
        });
      } finally {
        await page.close();
        server.closeAllConnections();
        server.close();
      }
    },
    async close() {
      await browser?.close();
      browser = undefined;
    },
  };
}
