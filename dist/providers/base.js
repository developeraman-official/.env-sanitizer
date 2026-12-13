"use strict";
/**
 * Base provider adapter interface
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderAdapter = void 0;
class ProviderAdapter {
    sanitizer;
    constructor(sanitizer) {
        this.sanitizer = sanitizer;
    }
    /**
     * Sanitize content using core sanitizer
     */
    sanitizeContent(content) {
        const result = this.sanitizer.sanitize(content);
        return result.content;
    }
}
exports.ProviderAdapter = ProviderAdapter;
//# sourceMappingURL=base.js.map