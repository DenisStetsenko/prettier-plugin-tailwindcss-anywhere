import { dirname } from "node:path";
import { type ParserOptions, resolveConfigFile } from "prettier";
import { type Sorter, createSorter } from "prettier-plugin-tailwindcss/sorter";
import { defaultRegex, phpRegex } from "./regex.js";
import type { AnywhereNode } from "./types.js";

// Reads the options the way prettier-plugin-tailwindcss does, including its
// deprecated ways to name a stylesheet.
const createSorterFromOptions = async (
  options: ParserOptions,
): Promise<Sorter> => {
  const config = options.tailwindConfig as string | undefined;
  const isStylesheet = config?.endsWith(".css");
  const configFile = await resolveConfigFile(options.filepath);

  const sorterOptions = {
    base: configFile ? dirname(configFile) : undefined,
    filepath: options.filepath,
    configPath: isStylesheet ? undefined : config,
    stylesheetPath: (options.tailwindStylesheet ||
      options.tailwindEntryPoint ||
      (isStylesheet ? config : undefined)) as string | undefined,
    preserveWhitespace: options.tailwindPreserveWhitespace as boolean,
    preserveDuplicates: options.tailwindPreserveDuplicates as boolean,
    // Supported at runtime, but missing from the published types.
    packageName: options.tailwindPackageName,
  };

  return createSorter(sorterOptions);
};

export const parse = async (
  text: string,
  options: ParserOptions,
): Promise<AnywhereNode> => {
  let formattedText = "";
  let lastIndex = 0;
  let sorter: Sorter | undefined;
  const regex =
    (options.regex as string | undefined) ??
    (options.filepath?.endsWith(".php") ? phpRegex : defaultRegex);

  // The "d" flag records where each group matched, so that only the captured
  // text is replaced, not every identical string elsewhere in the file.
  const matches = text.matchAll(new RegExp(regex, "dg"));

  for (const match of matches) {
    // Take the first group that participated in the match, so that a regex can
    // use alternation to cover several places where classes appear, each
    // branch carrying its own capturing group.
    const group = match.findIndex(
      (value, index) => index > 0 && value !== undefined,
    );

    if (group === -1) {
      continue;
    }

    const value = match[group];
    const [start, end] = match.indices[group];

    // A group captured inside a lookaround can overlap text already replaced,
    // so it is left as is.
    if (start < lastIndex) {
      continue;
    }

    // Words of template code would be sorted as if they were classes, which can
    // move a class out of its condition, so a value containing code is left as
    // is. The signs of code are a quote outside of brackets, unlike the ones in
    // content-["x"], and the tags <?, <%, {%, {#, {/ and @end.
    if (/["'](?<!\[[^\s\]]*["'])|<[?%]|\{[%#/]|@end/.test(value)) {
      continue;
    }

    // The sorter trims the value, but the spaces around a class list that is
    // only part of an attribute separate it from its neighbours, so they are
    // kept.
    const isWholeAttribute =
      /\w="$/.test(text.slice(0, start).slice(-3)) && text[end] === '"';
    const classes = isWholeAttribute ? value : value.trim();

    sorter ??= await createSorterFromOptions(options);
    const [fixedClasses] = sorter.sortClassAttributes([classes]);

    formattedText +=
      text.slice(lastIndex, start) + value.replace(classes, () => fixedClasses);
    lastIndex = end;
  }

  formattedText += text.slice(lastIndex);

  return {
    body: formattedText,
    start: 0,
    end: text.length,
  };
};
