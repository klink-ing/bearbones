// Demo exercising the bearbones primitives end-to-end. Once the parser:before
// hook fires, every `css('p-4', ...)` call has been lowered to Panda's native
// object form before the extractor sees it, so the resulting CSS file contains
// the expected atomic classes.
//
// The bearbones `codegen:prepare` hook patches Panda's emitted `css.d.ts` so
// `css()` accepts utility strings + marker condition keys natively — no cast
// needed at the call site.
import { css, cx } from "../styled-system/css";
import { cardMarker, innerMarker, rowMarker } from "./markers.ts";

export function Demo() {
  return (
    <main className={css("p-8", "gap-4", "flex", "flex-col", "max-w-3xl")}>
      <h1 className={css("text-2xl", "font-bold")}>bearbones demo</h1>

      {/* Marker anchor + child styling itself based on parent's hover. */}
      <article
        className={cx(
          css("p-4", "p-8", "rounded-md", "shadow-sm", "bg-white", {
            _hover: ["bg-blue-800", "text-white"],
          }),
          cardMarker.anchor,
        )}
      >
        <h2
          className={css("text-lg", "font-bold", {
            [cardMarker._hover.is.ancestor]: "text-blue-500",
            [cardMarker("&:hover").is.siblingAny]: "text-blue-500",
          })}
        >
          Card title
        </h2>
        <p
          className={css("text-sm", "text-gray-500", {
            [cardMarker._hover.is.ancestor]: "text-gray-700",
          })}
        >
          Hover the card to see both lines change colour.
        </p>
      </article>

      {/* Multiple nested markers: span responds to either ancestor independently. */}
      <div className={cx(css("p-2", "rounded-md", "bg-gray-100"), rowMarker.anchor)}>
        <article className={cx(css("p-4", "rounded-md", "bg-white"), cardMarker.anchor)}>
          <span
            className={css("text-sm", {
              [rowMarker._hover.is.ancestor]: "text-blue-500",
              [cardMarker._hover.is.ancestor]: "text-red-500",
            })}
          >
            Hovers respond to either ancestor independently.
          </span>
        </article>
      </div>
      {/* Layout utilities: sizing, position and inset, z-index, flex, overflow. */}
      <div className={css("flex", "flex-row", "flex-wrap", "gap-4", "items-start")}>
        <div className={css("relative", "w-1/2", "shrink-0", "p-4", "rounded-md", "bg-gray-100")}>
          A relative box with a badge pinned past its corner.
          <span
            className={css(
              "absolute",
              "-top-2",
              "-right-2",
              "z-10",
              "size-6",
              "rounded-full",
              "bg-blue-500",
            )}
          />
        </div>
        <ul
          className={css(
            "grow",
            "self-stretch",
            "max-h-24",
            "min-w-0",
            "overflow-y-auto",
            "overflow-x-hidden",
            "p-2",
            "rounded-md",
            "bg-gray-100",
          )}
        >
          {["One", "Two", "Three", "Four", "Five", "Six"].map((item) => (
            <li key={item} className={css("h-6")}>
              {item}: this list scrolls inside a max-height
            </li>
          ))}
        </ul>
        <div
          className={css("sticky", "top-0", "inset-x-0", "w-full", "h-auto", "p-2", "bg-blue-50")}
        >
          Full-width sticky strip
        </div>
      </div>

      {/*
        Typography: each `type-<use>-<size>[-<weight>]` sets every text
        property at once. <b> and <i> follow the nearest type-* ancestor.
      */}
      <section className={css("flex", "flex-col", "gap-2", "p-4", "rounded-md", "bg-gray-100")}>
        <span className={css("type-label-100", "text-gray-500")}>Typography</span>
        <h2 className={css("type-display-300")}>Display: the brand face</h2>
        <h3 className={css("type-title-400-heavy")}>
          Title 400 heavy, with <i>italic</i> inside
        </h3>
        <p className={css("type-body-200")}>
          Body 200 for interface text. Its <b>bold</b> is the quieter medium weight.
        </p>
        <p className={css("type-paragraph-300")}>
          Paragraph 300 is for reading, on looser leading. Its <b>bold</b> is the use&apos;s heavy
          weight, and <em>emphasis</em> is italic. A{" "}
          <a href="#typography" className={css("type-bold", "text-blue-500")}>
            type-bold link
          </a>{" "}
          is bold without changing its tag.
        </p>
        <p className={css("type-caption-100", "text-gray-500")}>Caption 100: posted 3 hours ago</p>
        <code className={css("type-code-200")}>type-code-200 sets monospace at 90%</code>
      </section>

      {/* Object form for one-off styles that are outside the utility vocabulary. */}
      <div
        className={css({
          gap: "[calc(var(--spacing-4) + 0.5rem)]",
          padding: "[1rem]",
          backgroundColor: "blue.50",
          borderRadius: "md",
        })}
      >
        Object-form styles work alongside utility strings.
      </div>

      <div
        className={css("p-4", "rounded-md", "bg-gray-500", {
          _hover: ["bg-red-800", "text-white", { bg: "blue.800" }],
        })}
      >
        hover background color should be blue
      </div>

      {/*
        StyleX-style `when` chains. Both shapes lower to literal Panda
        condition keys at build time; prescan registers the (modifier,
        relation) pairs so Panda's extractor emits matching CSS.
      */}
      <article
        className={cx(
          cardMarker.anchor,
          css("p-4", "rounded-md", "bg-gray-100", {
            // Underscore form: explicit `.is.<relation>` against a known state.
            [innerMarker._focusVisible.is.descendant]: "bg-blue-500",
          }),
        )}
      >
        <label className={cx("flag-error", css("text-sm"))}>
          When this input receives :focus-visible, the cards background turns blue and the next
          paragraph text turns white.
          <input
            type="text"
            className={cx(
              innerMarker.anchor,
              css("border-black", {
                borderWidth: 1,
                _focusVisible: {
                  outlineWidth: "1px",
                  outlineColor: "blue.500",
                },
              }),
            )}
          />
        </label>
        <p
          className={cx(
            css("text-sm", {
              // Call form: arbitrary CSS-fragment modifier.
              [cardMarker("&:has(*:focus-visible)").is.ancestor]: "text-white",
              [cardMarker("&:has(.flag-error)").is.ancestor]: "text-red-500",
            }),
          )}
        >
          Adding `.flag-error` anywhere inside the card flips this line red via `:has(...)`.
        </p>
      </article>
    </main>
  );
}
