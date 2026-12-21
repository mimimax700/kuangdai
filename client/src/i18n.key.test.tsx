import { forwardRef, type AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LanguageProvider, TranslateTree } from "./i18n";

const ForwardRefLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(
  ({ children, ...props }, ref) => <a ref={ref} {...props}>{children}</a>,
);

describe("TranslateTree list keys", () => {
  it("keeps generated arrays keyed, including children passed through a ForwardRef", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      renderToStaticMarkup(
        <LanguageProvider>
          <TranslateTree>
            <div>
              <header>
                <ForwardRefLink href="/">
                  <span>Brand mark</span>
                  <span>Brand name</span>
                </ForwardRefLink>
                <nav>
                  <div>Navigation item</div>
                  <a href="/contact">Contact</a>
                </nav>
              </header>
              <main>
                <section>Home content</section>
                <section>Another section</section>
              </main>
              <footer>
                <p>Footer copy</p>
                <a href="#top">Back to top</a>
              </footer>
            </div>
          </TranslateTree>
        </LanguageProvider>,
      );

      const warnings = consoleError.mock.calls.flat().map(String).join(" ");
      expect(warnings).not.toContain("Each child in a list should have a unique");
      expect(warnings).not.toContain('"key" prop');
    } finally {
      consoleError.mockRestore();
    }
  });
});
