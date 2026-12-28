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

  it("leaves a value containing a double quote as is", async () => {
    const result = await format(
      `<div class='uppercase content-["x"] relative'></div><div class='p-0 container m-0'></div>`,
      {
        parser: "anywhere",
        // @ts-ignore
        plugins: [plugin],
        regex: "class='([^']*)'",
      },
    );

    expect(result).toMatchInlineSnapshot(
      `"<div class='uppercase content-["x"] relative'></div><div class='container m-0 p-0'></div>"`,
    );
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
