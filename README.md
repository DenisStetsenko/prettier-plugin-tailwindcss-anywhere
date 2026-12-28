# prettier-plugin-tailwindcss-anywhere

[![](https://github.com/DenisStetsenko/prettier-plugin-tailwindcss-anywhere/actions/workflows/ci.yaml/badge.svg?branch=main)](https://github.com/DenisStetsenko/prettier-plugin-tailwindcss-anywhere/actions/workflows/ci.yaml?query=branch:main)
[![codecov](https://codecov.io/github/DenisStetsenko/prettier-plugin-tailwindcss-anywhere/graph/badge.svg?token=GAGRZ7BEZ7)](https://codecov.io/github/DenisStetsenko/prettier-plugin-tailwindcss-anywhere)
[![NPM Version](https://img.shields.io/npm/v/%40denstetsenko%2Fprettier-plugin-tailwindcss-anywhere)](https://www.npmjs.com/package/@denstetsenko/prettier-plugin-tailwindcss-anywhere)
[![NPM Downloads](https://img.shields.io/npm/dm/%40denstetsenko%2Fprettier-plugin-tailwindcss-anywhere)](https://www.npmjs.com/package/@denstetsenko/prettier-plugin-tailwindcss-anywhere)

A Prettier plugin for sorting TailwindCSS classes **in any HTML-like language, like Twig etc**⚡

> [!NOTE]
> This is a maintained fork of [@ttskch/prettier-plugin-tailwindcss-anywhere](https://github.com/ttskch/prettier-plugin-tailwindcss-anywhere) by Takashi Kanemoto, published as `@denstetsenko/prettier-plugin-tailwindcss-anywhere`.

## Requirements

* Node: `>= 20.19 < 27`

## Installation

```shell
npm install -D prettier \
               prettier-plugin-tailwindcss \
               @denstetsenko/prettier-plugin-tailwindcss-anywhere
```

## Usage

This plugin is intended to be used in conjunction with [prettier-plugin-tailwindcss](https://github.com/tailwindlabs/prettier-plugin-tailwindcss).

For example, by setting `.prettierrc` as follows, you can sort classes even in files of template engines such as [Twig](https://twig.symfony.com/) that cannot be processed by prettier-plugin-tailwindcss.

```json5
// .prettierrc
{
  "plugins": ["prettier-plugin-tailwindcss", "@denstetsenko/prettier-plugin-tailwindcss-anywhere"],
  "overrides": [
    {
      "files": "*.html.twig",
      "options": {
        "parser": "anywhere",
      }
    }
  ]
}
```

### Before

```twig
{% extends 'base.html.twig' %}

{% block content %}
  <div class="space-y-4 flex-col flex">
    <div class="p-4 rounded-lg bg-blue-500 text-white rounded-lg p-4">
      Hello, {{ name }}!
    </div>
  </div>
{% endblock %}
```

### After

```diff
  {% extends 'base.html.twig' %}

  {% block content %}
-   <div class="space-y-4 flex-col flex">
+   <div class="flex flex-col space-y-4">
-     <div class="p-4 rounded-lg bg-blue-500 text-white rounded-lg p-4">
+     <div class="rounded-lg bg-blue-500 p-4 text-white">
        Hello, {{ name }}!
      </div>
    </div>
  {% endblock %}
```

## Options

### `regex`

**default:** `(?<![\w:-])class="([^"]*)"`, and [separate rules](#php) for `*.php` files

The `regex` option allows you to specify the part that corresponds to the value of the class attribute using a regular expression.

The lookbehind `(?<![\w:-])` skips attributes that hold code rather than a class list, such as `:class` and `x-bind:class`. Keep it if you write your own `regex`.

A value containing template code is left as is, because sorting it could move a class out of its condition. The plugin recognizes code by `<?`, `<%`, `{%`, `{{`, `{#`, `{/`, `@end` and by quotes outside of brackets, as in `' . $x . '`. To sort the classes around that code, use a `regex` that captures only them.

For example, if you have the following text:

```twig
<div class="space-y-4 flex-col flex {% if foo %}is-foo{% endif %}">
```

In this case, you can specify the following `regex` to sort only the part before `{% if foo %}`.

```json5
{
  "options": {
    "parser": "anywhere",
    "regex": "(?<![\\w:-])class=\"([^{}\"]*)(?:\"| {)", // <-- here
  }
}
```

```diff
- <div class="space-y-4 flex-col flex {% if foo %}is-foo{% endif %}">
+ <div class="flex flex-col space-y-4 {% if foo %}is-foo{% endif %}">
```

> [!NOTE]
> Note that you need to surround the part you want to see as the class attribute value with `()` so that the plugin can backreference it.

If classes appear in more than one place in your templates, use alternation and give each branch its own capturing group. The plugin uses the first group that participated in the match, so only one of the branches has to apply at a time.

For example, to sort the classes in single-quoted attributes as well:

```json5
{
  "options": {
    "parser": "anywhere",
    "regex": "(?<![\\w:-])class=\"([^\"]*)\"|(?<![\\w:-])class='([^']*)'",
  }
}
```

### PHP

For `*.php` files the plugin has its own rules, so you do not need a `regex`. If you set one, it replaces these rules.

```json5
{
  "files": "*.php",
  "options": {
    "parser": "anywhere",
  }
}
```

```diff
- <div class="p-0 container <?= $x ? 'relative after:content-[\'\'] inline-block' : 'p-4 flex' ?> pb-4 block">
-   <?php the_post_thumbnail( 'large', [ 'class' => 'w-full h-auto block' ] ); ?>
+ <div class="container p-0 <?= $x ? 'relative inline-block after:content-[\'\']' : 'flex p-4' ?> block pb-4">
+   <?php the_post_thumbnail( 'large', [ 'class' => 'block h-auto w-full' ] ); ?>
  </div>
```

The plugin sorts:

* the classes before and after a PHP tag in the attribute
* the string that a tag in the attribute prints: `<?= 'p-4 flex' ?>`, both strings of a ternary, also in `esc_attr( ... )`, or a fallback after `?:` or `??`; `<?php echo ...; ?>` works the same
* the value of `'class' => '...'`, anywhere in the file

It leaves as is:

* double-quoted PHP strings
* strings that are compared, used as an array key or passed to a function other than `esc_attr()`, because they may not be classes
* strings in a tag that does more than print one value, such as `<?php if ( $x ) { echo 'p-4 flex'; } ?>`
* strings joined with `.` in a tag, and strings that touch the text around the tag, because one class may be split between them, as in `'flex p-' . $size` or `md:<?= $x ? 'p-4 flex' : '' ?>`
* a value of `'class' => '...'` that ends in `-` or `:`, such as `'flex p-'`, because other code may complete its last class. If your code adds text without a space to a value that ends in a whole word, as in `$args['class'] . '--active'`, sorting can change which class gets it

## Getting involved

```shell
pnpm install

# Develop...

pnpm check
pnpm test
pnpm build
```

Thanks! 🎉
