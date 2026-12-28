const attribute = String.raw`(?<![\w:-])class="`;

export const defaultRegex = `${attribute}([^"]*)"`;

// The end of a class list inside an attribute: the end of the attribute or a
// PHP tag separated by a space. In "p-<?= $x ?>" the tag continues the class.
const list = String.raw`([^"<]*)(?:"| <)`;

// A string that is compared, used as a key, or ends in the middle of a class
// completed by concatenation, as in 'p-' . $x, is not a class list.
const string = String.raw`'((?:[^'\\]|\\.)*)'(?!\s*[=!<>])(?:(?<=\s')|(?!\s*\.))`;

// Steps over whole strings, so that a closing quote is never taken for an
// opening one.
const insidePhpTag = String.raw`${attribute}[^"]*<\?(?:[^"'?]|\?(?!>)|'(?:[^'\\]|\\.)*')*`;

export const phpRegex = [
  // class="p-4 flex"
  `${attribute}${list}`,
  // class="<?= $x ?> p-4 flex"
  String.raw`(?<=${attribute}[^"]*\?>\s)${list}`,
  // class="<?= $x ? 'p-4 flex' : 'p-4 block' ?>"
  String.raw`(?<=${insidePhpTag}(?:(?<=<\?)=|\becho\b|[?:])\s*)${string}`,
  // [ 'class' => 'p-4 flex' ]
  String.raw`'class'\s*=>\s*${string}`,
].join("|");
