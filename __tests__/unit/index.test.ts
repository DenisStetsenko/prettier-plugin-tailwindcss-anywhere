import { fileURLToPath } from "node:url";
import { format, formatWithCursor } from "prettier";
import * as prettierPluginTailwindcss from "prettier-plugin-tailwindcss";
import { describe, expect, it } from "vitest";
import * as plugin from "../../src/index.js";

describe("index", () => {
  it("without options", async () => {
    const result = await format(
      `{% block foo %}<div class="items-center ms-auto flex gap-[1.5rem] flex ms-auto">{{ bar }}</div>{% endblock %}`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
      },
    );

    expect(result).toMatchInlineSnapshot(`
      "{% block foo %}<div class="ms-auto flex items-center gap-[1.5rem]">{{ bar }}</div>{% endblock %}"
    `);
  });

  it("with regex option", async () => {
    const result = await format(
      `{% block foo %}<div class="items-center ms-auto flex gap-[1.5rem] flex ms-auto {% if buz %}is-buz{% endif %}">{{ bar }}</div>{% endblock %}`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        regex: 'class="([^{}"]*)(?:"| {)',
      },
    );

    expect(result).toMatchInlineSnapshot(`
      "{% block foo %}<div class="ms-auto flex items-center gap-[1.5rem] {% if buz %}is-buz{% endif %}">{{ bar }}</div>{% endblock %}"
    `);
  });

  it("forwards prettier-plugin-tailwindcss options", async () => {
    const result = await format(`<div class="p-0 container m-0 p-0"></div>`, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [prettierPluginTailwindcss, plugin],
      tailwindPreserveDuplicates: true,
    });

    expect(result).toMatchInlineSnapshot(`
      "<div class="container m-0 p-0 p-0"></div>"
    `);
  });

  it.each(["tailwindStylesheet", "tailwindEntryPoint", "tailwindConfig"])(
    "resolves a relative %s against the Prettier config",
    async (option) => {
      const result = await format(`<div class="text-brand p-4"></div>`, {
        parser: "anywhere",
        filepath: fileURLToPath(
          new URL("../fixtures/project/views/index.php", import.meta.url),
        ),
        // @ts-ignore
        plugins: [prettierPluginTailwindcss, plugin],
        [option]: "./input.css",
      });

      expect(result).toBe(`<div class="p-4 text-brand"></div>`);
    },
  );

  it("keeps the whitespace with tailwindPreserveWhitespace", async () => {
    const result = await format(`<div class="\n  p-4\n  flex\n"></div>`, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [prettierPluginTailwindcss, plugin],
      tailwindPreserveWhitespace: true,
    });

    expect(result).toBe(`<div class="\n  flex\n  p-4\n"></div>`);
  });

  it("quotes inside an arbitrary value", async () => {
    const result = await format(
      `<div class="uppercase after:content-[''] relative"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<div class="relative uppercase after:content-['']"></div>"`,
    );
  });

  it("with a regex using alternation", async () => {
    const result = await format(
      `<div class="p-0 container <?= $x ? 'items-center m-0 flex' : '' ?>"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        regex:
          'class="([^"<]*)(?:"| <)|(?<=class="[^"]*<\\?[^"\']*)\'([^\']*)\'',
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<div class="container p-0 <?= $x ? 'm-0 flex items-center' : '' ?>"></div>"`,
    );
  });

  it.each([
    ["the attribute", `<a class="p-4 flex">`, `<a class="flex p-4">`],
    [
      "the attribute before a PHP tag",
      `<a class="p-4 flex <?= $x ?>">`,
      `<a class="flex p-4 <?= $x ?>">`,
    ],
    [
      "the classes after a PHP tag",
      `<a class="<?= $x ?> p-4 flex">`,
      `<a class="<?= $x ?> flex p-4">`,
    ],
    [
      "a printed string",
      `<a class="<?= 'p-4 flex' ?>"><a class="<?php echo 'p-4 flex'; ?>">`,
      `<a class="<?= 'flex p-4' ?>"><a class="<?php echo 'flex p-4'; ?>">`,
    ],
    [
      "both strings of a ternary",
      `<a class="<?= $x['a'] === 'b' ? 'p-4 flex' : 'p-0 after:content-[\\'\\'] block' ?>">`,
      `<a class="<?= $x['a'] === 'b' ? 'flex p-4' : 'block p-0 after:content-[\\'\\']' ?>">`,
    ],
    [
      "a ternary in esc_attr()",
      `<a class="<?= esc_attr( $x ? 'p-4 flex' : 'p-0 block' ) ?>">`,
      `<a class="<?= esc_attr( $x ? 'flex p-4' : 'block p-0' ) ?>">`,
    ],
    [
      "a fallback",
      `<a class="<?= $x ?: 'p-4 flex' ?>"><a class="<?= $x['a b'] ?? 'p-4 flex' ?>">`,
      `<a class="<?= $x ?: 'flex p-4' ?>"><a class="<?= $x['a b'] ?? 'flex p-4' ?>">`,
    ],
    [
      "a ternary after a condition with parentheses",
      `<a class="<?= ( f( $x['a'], [ 'p-4 flex' ] ) && ! $y ) ? 'p-4 flex' : '' ?>">`,
      `<a class="<?= ( f( $x['a'], [ 'p-4 flex' ] ) && ! $y ) ? 'flex p-4' : '' ?>">`,
    ],
    [
      "a string separated by its own spaces",
      `<a class="a<?= $x ? ' p-4 flex ' : '' ?>b">`,
      `<a class="a<?= $x ? ' flex p-4 ' : '' ?>b">`,
    ],
    [
      "every part of an attribute with two PHP tags",
      `<a class="p-4 flex <?= $x ? 'p-4 flex' : '' ?> p-0 block <?= $y ? 'p-2 grid' : '' ?> p-1 hidden">`,
      `<a class="flex p-4 <?= $x ? 'flex p-4' : '' ?> block p-0 <?= $y ? 'grid p-2' : '' ?> hidden p-1">`,
    ],
    [
      "an attribute on several lines",
      `<a class="p-4 flex\r\n\t<?= $x\r\n\t? 'p-4 flex'\r\n\t: 'p-0 block' ?>\r\n\tp-2 grid\r\n<?= $y ?>">`,
      `<a class="flex p-4\r\n\t<?= $x\r\n\t? 'flex p-4'\r\n\t: 'block p-0' ?>\r\n\tgrid p-2\r\n<?= $y ?>">`,
    ],
    [
      "a string after a class with a function",
      `<a class="w-[calc(1.5rem+var(--a))] <?= $x ? 'p-4 flex' : '' ?>">`,
      `<a class="w-[calc(1.5rem+var(--a))] <?= $x ? 'flex p-4' : '' ?>">`,
    ],
    [
      "a class containing <",
      `<a class="p-4 [@media(width<600px)]:hidden flex">`,
      `<a class="flex p-4 [@media(width<600px)]:hidden">`,
    ],
    [
      "an array value",
      `<?php f( [ 'class' => 'p-4 flex' ] ); ?>`,
      `<?php f( [ 'class' => 'flex p-4' ] ); ?>`,
    ],
  ])("sorts in a PHP file: %s", async (_, text, expected) => {
    for (const input of [text, expected]) {
      const result = await format(input, {
        parser: "anywhere",
        filepath: "index.php",
        endOfLine: "auto",
        // @ts-ignore
        plugins: [plugin],
      });

      expect(result).toBe(expected);
    }
  });

  it.each([
    ["a variable", `<?php $s = 'p-4 flex'; ?>`],
    ["another attribute", `<a :class="p-4 flex" id="<?= 'p-4 flex' ?>">`],
    ["a compared string", `<a class="<?= $x === 'p-4 flex' ? 'a' : 'b' ?>">`],
    [
      "a string compared after a ternary",
      `<a class="<?= $x ? 'p-4 flex' === $y : '' ?>">`,
    ],
    ["an array index", `<a class="<?= $x['p-4 flex'] ?>">`],
    ["an array key", `<a class="<?= f( [ 'p-4 flex' => $x ] ) ?>">`],
    ["an argument", `<a class="<?= f( 'p-4 flex' ) ?>">`],
    [
      "a class completed by concatenation",
      `<a class="<?= $x ? 'flex p-' . $y : '' ?>"><?php f( [ 'class' => 'flex p-' . $y ] ); ?>`,
    ],
    [
      "a class completed after a parenthesis",
      `<a class="<?= ( $x ? 'flex p-' : 'flex m-' ) . $y ?>">`,
    ],
    [
      "a class completed after the tag",
      `<a class="<?= $x ? 'flex p-' : 'flex m-' ?>4"><a class="<?= 'flex p-' ?><?= $y ?>">`,
    ],
    [
      "a class started before the tag",
      `<a class="md:<?= $x ? 'p-4 flex' : 'p-0 block' ?>">`,
    ],
    [
      "a class started before a parenthesis",
      `<a class="<?= 'md:' . ( $x ? 'p-4 flex' : 'p-0 block' ) ?>">`,
    ],
    [
      "code after a string ending in a colon",
      `<a class="<?= f( 'a:' ) . ' p-4 flex' ?>">`,
    ],
    [
      "a class in the attribute completed by a tag",
      `<a class="flex p-<?= $y ?>">`,
    ],
    [
      "an array value ending in an unfinished class",
      `<?php $a = [ 'class' => 'flex p-' ]; $b = [ 'class' => 'flex md:' ]; ?>`,
    ],
    [
      "a compared array value",
      `<?php f( [ 'class' => 'p-4 flex' === $y ] ); ?>`,
    ],
    [
      "a string followed by a second output",
      `<a class="<?php echo 'flex p-'; echo $y; ?>"><a class="<?= 'flex p-', $y ?>"><a class="<?php echo $x ? 'flex p-' : 'flex m-'; echo $y; ?>">`,
    ],
    [
      "a string after a first output",
      `<a class="<?php echo 'md:'; echo 'p-4 flex'; ?>"><a class="<?= $y, $x ? 'p-4 flex' : 'p-0 block' ?>">`,
    ],
    [
      "a ternary used as an array index",
      `<a class="<?= $m[ $x ? 'p-4 flex' : 'k' ] ?? 'm-0' ?>">`,
    ],
    [
      "a compared ternary",
      `<a class="<?= ( $x ? 'p-4 flex' : '' ) === $z ? 'a' : 'b' ?>">`,
    ],
    [
      "a ternary passed to a function",
      `<a class="<?= f( $x ? 'p-4 flex' : 'p-0 block' ) ?>">`,
    ],
    [
      "a match",
      `<a class="<?= match ( true ) { $x ? 'p-4 flex' : 'p-0 block' => $y } ?>">`,
    ],
    [
      "a string in a condition",
      `<a class="<?php if ( $x === 'p-4 flex' ) { echo 'p-4 flex'; } ?>">`,
    ],
    [
      "strings joined in PHP",
      `<a class="<?= 'p-4 flex ' . $y ?>"><a class="<?= 'a ' . ( $x ? 'p-4 flex' : '' ) ?>">`,
    ],
    [
      "one string of a ternary completed after the tag",
      `<a class="<?= $x ? 'flex p-' : 'block ' ?>4">`,
    ],
    [
      "one string of a ternary completing the text before the tag",
      `<a class="md:<?= $x ? ' a' : 'p-4 flex' ?>">`,
    ],
    [
      "classes joined by the line break that PHP removes after a tag",
      `<a class="<?= $x ?>\np-4 flex"><a class="<?= $x ? 'flex p-' : 'flex m-' ?>\n4"><a class="<?= $x ?>\n<?= $y ? 'p-4 flex' : '' ?>">`,
    ],
    ["double-quoted strings", `<a class="<?= $x ? "p-4 flex" : "" ?>">`],
    [
      "HTML joined in a PHP string",
      `<?php echo '<a class="p-4 flex ' . $y . '">'; ?>`,
    ],
  ])("leaves as is in a PHP file: %s", async (_, text) => {
    const result = await format(text, {
      parser: "anywhere",
      filepath: "index.php",
      // @ts-ignore
      plugins: [plugin],
    });

    expect(result).toBe(text);
  });

  it("prefers the regex option in a PHP file", async () => {
    const result = await format(
      `<a class="p-4 flex" data-class="p-4 flex"><?php f( [ 'class' => 'p-4 flex' ] ); ?>`,
      {
        parser: "anywhere",
        filepath: "index.php",
        // @ts-ignore
        plugins: [plugin],
        regex: 'data-class="([^"]*)"',
      },
    );

    expect(result).toBe(
      `<a class="p-4 flex" data-class="flex p-4"><?php f( [ 'class' => 'p-4 flex' ] ); ?>`,
    );
  });

  it("leaves identical text outside a match untouched", async () => {
    const result = await format(
      `<?php $s = 'p-0 container m-0'; ?><div class="p-0 container <?= $x ? 'p-0 container m-0' : '' ?>"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        regex:
          'class="([^"<]*)(?:"| <)|(?<=class="[^"]*<\\?[^"\']*)\'([^\']*)\'',
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<?php $s = 'p-0 container m-0'; ?><div class="container p-0 <?= $x ? 'container m-0 p-0' : '' ?>"></div>"`,
    );
  });

  it("sorts a value containing double quotes only inside brackets", async () => {
    const result = await format(
      `<div class='uppercase content-["x"] relative'></div><div class='data-[state="open"]:flex p-4'></div><?= '<div class='p-4 "flex" m-0'>' ?>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        regex: "class='([^']*)'",
      },
    );

    expect(result).toBe(
      `<div class='relative uppercase content-["x"]'></div><div class='p-4 data-[state="open"]:flex'></div><?= '<div class='p-4 "flex" m-0'>' ?>`,
    );
  });

  it.each([
    `p-4 ' . ( $x ? 'js-a flex js-b' : '' ) . ' m-0`,
    `w-[1px]'.($x ? 'js-a flex w-[3px]' : '').' m-0`,
    "p-4 ${x ? 'js-a flex js-b' : ''} m-0",
    "p-4 @if($x) flex @endif m-0",
    "p-4 {if $x} flex {/if} m-0",
    "p-4 {# flex #} m-0",
  ])("leaves a value containing code as is: %s", async (value) => {
    const text = `<div class="${value}"></div>`;
    const result = await format(text, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [plugin],
    });

    expect(result).toBe(text);
  });

  it("leaves a shortcode with quoted attributes as is", async () => {
    const text = `<div class="<?= do_shortcode('[btn class="p-4 flex m-0"]') ?>"></div>`;
    const result = await format(text, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [plugin],
      regex: "'([^']*)'",
    });

    expect(result).toBe(text);
  });

  it("keeps the spaces around a class list that is only part of the attribute", async () => {
    const result = await format(
      `<li class="item<?= $x ? ' p-4 flex' : '' ?>"></li><li class="<?= $x ? 'p-4 flex ' : '' ?>item"></li><li class="a<?= ' ' ?>b"></li><li class="a<?=' p-4 flex'?>"></li>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        regex:
          'class="([^"<]*)(?:"| <)|(?<=class="[^"]*<\\?[^"\']*)\'([^\']*)\'',
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<li class="item<?= $x ? ' flex p-4' : '' ?>"></li><li class="<?= $x ? 'flex p-4 ' : '' ?>item"></li><li class="a<?= ' ' ?>b"></li><li class="a<?=' flex p-4'?>"></li>"`,
    );
  });

  it("trims the spaces around a whole attribute value", async () => {
    const result = await format(`<div class="\n  p-4\n  flex\n"></div>`, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [plugin],
    });

    expect(result).toMatchInlineSnapshot(`"<div class="flex p-4"></div>"`);
  });

  it("leaves bound class attributes as is", async () => {
    const result = await format(
      `<div class="p-4 flex" :class="{ 'p-4 flex mt-2': open }" x-bind:class="hidden ? 'a' : 'b'"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<div class="flex p-4" :class="{ 'p-4 flex mt-2': open }" x-bind:class="hidden ? 'a' : 'b'"></div>"`,
    );
  });

  it("leaves a value containing template code as is", async () => {
    const result = await format(
      `<div class="grow<?= $x ? ' flex p-4 mt-2' : '' ?>"></div><div class="p-4 {% if x %}flex{% endif %} flex"></div><div class="p-4 <%= x %> flex"></div><div class="p-4 flex"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<div class="grow<?= $x ? ' flex p-4 mt-2' : '' ?>"></div><div class="p-4 {% if x %}flex{% endif %} flex"></div><div class="p-4 <%= x %> flex"></div><div class="flex p-4"></div>"`,
    );
  });

  it("with a regex capturing overlapping groups", async () => {
    const result = await format(`<div class="p-0 container m-0"></div>`, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [plugin],
      regex: '(?<=class="([^"]*)) ',
    });

    expect(result).toMatchInlineSnapshot(
      `"<div class="p-0 container m-0"></div>"`,
    );
  });

  it("with a regex capturing nothing", async () => {
    const result = await format(`<div class="p-0 container m-0"></div>`, {
      parser: "anywhere",
      // @ts-ignore
      plugins: [plugin],
      regex: 'class="[^"]*"',
    });

    expect(result).toMatchInlineSnapshot(
      `"<div class="p-0 container m-0"></div>"`,
    );
  });

  it("repeating classes", async () => {
    const result = await format(
      `<div class="p-0 container m-0"></div><div class="p-0 container m-0"></div><div class="p-0 container m-0"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
      },
    );

    expect(result).toMatchInlineSnapshot(`
      "<div class="container m-0 p-0"></div><div class="container m-0 p-0"></div><div class="container m-0 p-0"></div>"
    `);
  });

  it("with a cursor offset", async () => {
    const result = await formatWithCursor(
      `<div class="p-0 container m-0"></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        cursorOffset: 0,
      },
    );

    expect(result).toMatchInlineSnapshot(`
      {
        "comments": [],
        "cursorOffset": 0,
        "formatted": "<div class="container m-0 p-0"></div>",
      }
    `);
  });
});
