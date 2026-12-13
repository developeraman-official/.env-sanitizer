"use strict";
/**
 * .env file parser
 * Handles: key=value, export key=value, quoted values, multiline, comments
 * Pure TypeScript — no VS Code dependencies
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseEnvContent = parseEnvContent;
exports.serializeEntries = serializeEntries;
/**
 * Parse .env file content into entries
 */
function parseEnvContent(content) {
    const entries = [];
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNum = i + 1;
        // Skip empty lines and comments
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) {
            continue;
        }
        const entry = parseLine(line, lineNum);
        if (entry) {
            entries.push(entry);
        }
    }
    return entries;
}
/**
 * Parse a single line into ParsedEntry
 * Returns null if line is not a valid key=value pair
 */
function parseLine(line, lineNum) {
    // Check for export prefix
    const exportMatch = line.match(/^\s*export\s+(.+)$/);
    const isExport = !!exportMatch;
    const content = exportMatch ? exportMatch[1] : line;
    // Find first unquoted '='
    const eqIndex = findUnquotedEquals(content);
    if (eqIndex === -1) {
        return null; // Not a key=value line
    }
    const key = content.substring(0, eqIndex).trim();
    if (!key || !isValidKey(key)) {
        return null;
    }
    let valuePart = content.substring(eqIndex + 1);
    const { value, quoteStyle, trailingComment } = parseValue(valuePart);
    // Reconstruct raw line for fidelity
    const rawLine = reconstructRawLine(key, valuePart, isExport);
    return {
        key,
        value,
        rawLine,
        lineNum,
        isExport,
        quoteStyle,
        trailingComment
    };
}
/**
 * Find index of first '=' not inside quotes
 */
function findUnquotedEquals(str) {
    let inSingle = false;
    let inDouble = false;
    let escape = false;
    for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (escape) {
            escape = false;
            continue;
        }
        if (c === '\\') {
            escape = true;
            continue;
        }
        if (c === "'" && !inDouble) {
            inSingle = !inSingle;
            continue;
        }
        if (c === '"' && !inSingle) {
            inDouble = !inDouble;
            continue;
        }
        if (c === '=' && !inSingle && !inDouble) {
            return i;
        }
    }
    return -1;
}
/**
 * Validate key name (POSIX-like: letters, digits, underscore, not starting with digit)
 */
function isValidKey(key) {
    return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key);
}
/**
 * Parse value part (right of =), handling quotes, escapes, comments
 */
function parseValue(valuePart) {
    const trimmed = valuePart.trimStart();
    // Check for quoted value
    if (trimmed.startsWith('"')) {
        return parseQuotedValue(trimmed, '"', 'double');
    }
    if (trimmed.startsWith("'")) {
        return parseQuotedValue(trimmed, "'", 'single');
    }
    // Unquoted value — parse until unescaped # or end
    return parseUnquotedValue(trimmed);
}
/**
 * Parse double or single quoted value
 */
function parseQuotedValue(str, quote, quoteStyle) {
    let value = '';
    let i = 1; // Skip opening quote
    let escape = false;
    for (; i < str.length; i++) {
        const c = str[i];
        if (escape) {
            // Handle escape sequences
            if (c === 'n')
                value += '\n';
            else if (c === 't')
                value += '\t';
            else if (c === 'r')
                value += '\r';
            else if (c === '\\')
                value += '\\';
            else if (c === quote)
                value += quote;
            else
                value += c; // Keep other escapes as-is
            escape = false;
            continue;
        }
        if (c === '\\') {
            escape = true;
            continue;
        }
        if (c === quote) {
            // Closing quote found
            i++;
            break;
        }
        value += c;
    }
    // Check for trailing comment
    const remaining = str.substring(i).trim();
    let trailingComment;
    if (remaining.startsWith('#')) {
        trailingComment = remaining.substring(1).trim();
    }
    return { value, quoteStyle, trailingComment, remaining };
}
/**
 * Parse unquoted value (stops at unescaped #)
 */
function parseUnquotedValue(str) {
    let value = '';
    let escape = false;
    for (let i = 0; i < str.length; i++) {
        const c = str[i];
        if (escape) {
            value += c;
            escape = false;
            continue;
        }
        if (c === '\\') {
            escape = true;
            continue;
        }
        if (c === '#') {
            // Comment starts
            const remaining = str.substring(i);
            const trailingComment = remaining.substring(1).trim();
            return { value: value.trimEnd(), quoteStyle: 'none', trailingComment, remaining };
        }
        value += c;
    }
    return { value: value.trimEnd(), quoteStyle: 'none', trailingComment: undefined, remaining: '' };
}
/**
 * Reconstruct raw line for fidelity (preserves original formatting)
 */
function reconstructRawLine(key, valuePart, isExport) {
    const prefix = isExport ? 'export ' : '';
    return `${prefix}${key}=${valuePart}`;
}
/**
 * Serialize entries back to .env format
 * Uses mocked values from entries
 */
function serializeEntries(entries) {
    return entries
        .map(entry => serializeEntry(entry))
        .join('\n');
}
/**
 * Serialize single entry
 */
function serializeEntry(entry) {
    // Handle pure comment lines
    if (entry.isComment) {
        return '# ' + (entry.commentText ?? '');
    }
    let line = '';
    if (entry.isExport) {
        line += 'export ';
    }
    line += entry.key + '=';
    const value = entry.value;
    // Apply quoting based on original style or value content
    if (entry.quoteStyle === 'double' || needsDoubleQuotes(value)) {
        line += '"' + escapeDoubleQuotes(value) + '"';
    }
    else if (entry.quoteStyle === 'single' || needsSingleQuotes(value)) {
        line += "'" + escapeSingleQuotes(value) + "'";
    }
    else {
        line += value;
    }
    if (entry.trailingComment) {
        line += ' # ' + entry.trailingComment;
    }
    return line;
}
/**
 * Check if value needs double quotes (contains spaces, special chars, etc.)
 */
function needsDoubleQuotes(value) {
    return /[\s#$`\\*]/.test(value) || value.includes('\n') || value.includes('\r');
}
/**
 * Check if value needs single quotes
 */
function needsSingleQuotes(value) {
    return /[\s#$`]/.test(value) && !value.includes('"');
}
/**
 * Escape for double-quoted string
 */
function escapeDoubleQuotes(value) {
    return value
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')
        .replace(/\$/g, '\\$')
        .replace(/`/g, '\\`')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t');
}
/**
 * Escape for single-quoted string
 */
function escapeSingleQuotes(value) {
    return value.replace(/'/g, "'\\''");
}
//# sourceMappingURL=parser.js.map