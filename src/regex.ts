const attribute = String.raw`(?<![\w:-])class="`;

export const defaultRegex = `${attribute}([^"]*)"`;

// The end of a class list inside an attribute: the end of the attribute or a
// PHP tag separated by a space. In "p-<?= $x ?>" the tag continues the class.
const list = String.raw`((?:[^"<]|<(?!\?))*)(?:"|\s<\?)`;

const characters = String.raw`(?:[^'\\]|\\.)*`;
const string = `'(${characters})'`;

// PHP removes a line break right after a tag, so it separates nothing.
const joiningLineBreak = String.raw`\n(?![\s"])`;

const nest = (inner: string) =>
  String.raw`[(\[](?:[^()\[\]"']|'${characters}'|${inner})*[)\]]`;
const parentheses = nest(nest(nest("(?!)")));

// Code of a single expression, stepping over whole strings and parentheses, so
// that nothing inside them is taken for a part of the expression.
const code = String.raw`(?:[^"'()\[\]{},;?]|\?(?!>)|'${characters}'|${parentheses})*`;

// Only a string that a PHP tag prints on its own is a class list. The tag is
// matched from its start to its end, because a second output could complete a
// class, and a string used as a key or compared must not change.
const tagStart = String.raw`<\?(?:=|php\s+echo\b)\s*(?:(?:esc_attr\(\s*)?${code}[?:]\s*)?`;
const tagEnd = String.raw`\s*(?::${code})?(?:\)\s*)?;?\s*\?>`;

// A string without a space at its start or end must not touch the text around
// the tag, as in "md:<?= $x ? 'p-4 flex' : '' ?>".
const beforeString = String.raw`(?:(?='\s)(?<=${attribute}[^"]*${tagStart})|(?<=${attribute}(?:[^"]*\s(?<!\?>\n))?${tagStart}))`;
const afterString = String.raw`(?:(?<=\s')(?=${tagEnd})|(?=${tagEnd}(?!${joiningLineBreak})[\s"]))`;

export const phpRegex = [
  // class="p-4 flex"
  `${attribute}${list}`,
  // class="<?= $x ?> p-4 flex"
  String.raw`(?<=${attribute}[^"]*\?>(?!${joiningLineBreak})\s)${list}`,
  // class="<?= $x ? 'p-4 flex' : 'p-4 block' ?>"
  `${beforeString}${string}${afterString}`,
  // [ 'class' => 'p-4 flex' ], unless the string is compared, joined to the
  // next one without a space, as in 'p-' . $x, or ends in an unfinished class,
  // as in 'flex p-', which other code may complete
  String.raw`'class'\s*=>\s*${string}(?<![-:]')(?!\s*[=!<>])(?:(?<=\s')|(?!\s*\.(?!\s*'\s)))`,
].join("|");
