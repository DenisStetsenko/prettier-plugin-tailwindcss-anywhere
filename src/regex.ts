const attribute = String.raw`(?<![\w:-])class="`;

export const defaultRegex = `${attribute}([^"]*)"`;

// The end of a class list inside an attribute: the end of the attribute or a
// PHP tag separated by a space. In "p-<?= $x ?>" the tag continues the class.
const list = String.raw`((?:[^"<]|<(?!\?))*)(?:"| <\?)`;

// A string that is compared, used as a key, or joined to the next one without
// a space, as in 'p-' . $x, is not a class list.
const string = String.raw`'((?:[^'\\]|\\.)*)'(?!\s*[=!<>])(?:(?<=\s')|(?!\s*\.(?!\s*'\s)))`;

// Steps over whole strings, so that a closing quote is never taken for an
// opening one.
const insidePhpTag = String.raw`${attribute}[^"]*<\?(?:[^"'?]|\?(?!>)|'(?:[^'\\]|\\.)*')*`;

const restOfTag = String.raw`(?:(?!\?>|<\?)[^"])*`;

// The first class continues the text before the tag or before a parenthesis,
// as in "md:<?= $x ? 'p-4 flex' : '' ?>" and 'md:' . ( $x ? 'p-4 flex' : '' ).
const joinedBefore = String.raw`(?:${attribute}[^"]*[^\s"]<\?|(?<!\s'\s*)\.\s*[^\s'"(]*\()${restOfTag}`;

// The last class continues in the text after the tag or after a parenthesis,
// as in "<?= $x ? 'flex p-' : 'flex m-' ?>4".
const joinedAfter = String.raw`${restOfTag}(?:\?>[^\s"]|\)\s*\.(?!\s*'\s))`;

export const phpRegex = [
  // class="p-4 flex"
  `${attribute}${list}`,
  // class="<?= $x ?> p-4 flex"
  String.raw`(?<=${attribute}[^"]*\?>\s)${list}`,
  // class="<?= $x ? 'p-4 flex' : 'p-4 block' ?>"
  String.raw`(?<=${insidePhpTag}(?:(?<=<\?)=|\becho\b|[?:])\s*)(?:(?='\s)|(?<!${joinedBefore}))${string}(?:(?<=\s')|(?!${joinedAfter}))`,
  // [ 'class' => 'p-4 flex' ]
  String.raw`'class'\s*=>\s*${string}`,
].join("|");
