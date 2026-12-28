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

**default:** `(?<![\w:-])class="([^"]*)"`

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

For example, in PHP classes live in the attribute itself, in string literals interpolated into it, and in arrays of attributes:

```php
<div class="p-0 container <?= $x ? 'relative after:content-[\'\'] inline-block' : 'p-4 flex' ?> pb-4 block">
  <?php the_post_thumbnail( 'large', [ 'class' => 'w-full h-auto block' ] ); ?>
</div>
```

```json5
{
  "options": {
    "parser": "anywhere",
    "regex": "(?<![\\w:-])class=\"([^\"<]*)(?:\"| <)|(?<=(?<![\\w:-])class=\"[^\"]*<\\?[^\"']*)'((?:[^'\\\\]|\\\\.)*)'|'class'\\s*=>\\s*'((?:[^'\\\\]|\\\\.)*)'|(?<=(?<![\\w:-])class=\"[^\"]*\\?>\\s)([^\"<]*)(?:\"| <)|(?<=(?<![\\w:-])class=\"[^\"]*<\\?(?:(?!\\?>)[^\"])*[?:]\\s*)'((?:[^'\\\\]|\\\\.)*)'",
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

The branches, in order, match:

1. the attribute itself, up to the first PHP tag
2. the first string inside a PHP tag, such as the first string of a ternary
3. the value of `'class' => '...'`, anywhere in the file
4. the classes after a PHP tag
5. a string after `?` or `:` inside a PHP tag, such as the second string of a ternary

Leave out the branches you do not need.

The lookbehind keeps the second branch from touching quoted strings elsewhere in the file, and letting the first branch stop at `<` rather than at `'` keeps arbitrary values such as `after:content-['']` intact. Matching the string body as `(?:[^'\\]|\\.)*` rather than `[^']*` steps over escaped quotes, so `after:content-[\'\']` survives instead of being cut in half at the first `\'`.

Only single-quoted PHP strings are covered. A double-quoted one already closes the attribute as far as a regular expression can tell, so the lookbehind never reaches into it. The attribute itself is still sorted by the first branch, the string is simply left alone:

```diff
- <div class="p-0 container <?= $x ? "items-center m-0 flex" : '' ?>">
+ <div class="container p-0 <?= $x ? "items-center m-0 flex" : '' ?>">
```

## Getting involved

```shell
pnpm install

# Develop...

pnpm check
pnpm test
pnpm build
```

Thanks! 🎉
