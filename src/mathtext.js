// Minimal markdown with KaTeX: paragraphs, "- " lists, **bold**, *italic*,
// $inline$ and $$display$$ math.
import katex from '../assets/vendor/katex/katex.mjs';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function tex(src, displayMode) {
  return katex.renderToString(src, { displayMode, throwOnError: false, strict: 'ignore', output: 'html' });
}

// Renders one line of text with inline math and emphasis.
export function renderMath(text) {
  return String(text).split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g).map((part) => {
    if (part.startsWith('$$') && part.length > 4) return tex(part.slice(2, -2), true);
    if (part.startsWith('$') && part.length > 2) return tex(part.slice(1, -1), false);
    return esc(part)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }).join('');
}

// Renders a short block of tutorial text.
export function renderBlock(text) {
  return String(text).trim().split(/\n\s*\n/).map((block) => {
    const lines = block.trim().split('\n').map((l) => l.trim());
    if (lines.every((l) => l.startsWith('- '))) {
      return `<ul>${lines.map((l) => `<li>${renderMath(l.slice(2))}</li>`).join('')}</ul>`;
    }
    return `<p>${renderMath(lines.join(' '))}</p>`;
  }).join('');
}

// Every math fragment in a string, used by tools/validate.mjs.
export function mathFragments(text) {
  const out = [];
  String(text).replace(/\$\$([^$]+)\$\$|\$([^$]+)\$/g, (_, d, i) => { out.push(d ?? i); return ''; });
  return out;
}
