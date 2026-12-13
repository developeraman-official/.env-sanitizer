"use strict";
/**
 * Provider adapter registry
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdapterRegistry = void 0;
const claude_1 = require("./claude");
const codex_1 = require("./codex");
const copilot_1 = require("./copilot");
const vecto_1 = require("./vecto");
const opencode_1 = require("./opencode");
class AdapterRegistry {
    adapters = new Map();
    enabledProviders = new Set();
    constructor(sanitizer, enabledProviders) {
        this.registerBuiltinAdapters(sanitizer);
        this.setEnabledProviders(enabledProviders);
    }
    registerBuiltinAdapters(sanitizer) {
        this.register(new claude_1.ClaudeAdapter(sanitizer));
        this.register(new codex_1.CodexAdapter(sanitizer));
        this.register(new copilot_1.CopilotAdapter(sanitizer));
        this.register(new vecto_1.VectoAdapter(sanitizer));
        this.register(new opencode_1.OpenCodeAdapter(sanitizer));
    }
    register(adapter) {
        this.adapters.set(adapter.id, adapter);
    }
    get(id) {
        return this.adapters.get(id);
    }
    getAll() {
        return Array.from(this.adapters.values());
    }
    getEnabled() {
        return this.getAll().filter(a => this.enabledProviders.has(a.id));
    }
    setEnabledProviders(providers) {
        this.enabledProviders = new Set(providers);
    }
    async activateAll(context) {
        await Promise.all(this.getEnabled().map(a => a.activate(context)));
    }
    async deactivateAll() {
        await Promise.all(this.getAll().map(a => a.deactivate()));
    }
    /**
     * Intercept file read for all enabled providers
     * Returns sanitized content if any provider handles it
     */
    async interceptRead(uri, content) {
        for (const adapter of this.getEnabled()) {
            if (adapter.handlesProvider(adapter.id)) {
                return adapter.interceptRead(uri, content);
            }
        }
        return content;
    }
    /**
     * Sanitize context for all enabled providers
     */
    async sanitizeContext(files) {
        let result = files;
        for (const adapter of this.getEnabled()) {
            const ctxAdapter = adapter;
            if (typeof ctxAdapter.filterContext === 'function') {
                result = await ctxAdapter.filterContext(result);
            }
            else if (typeof ctxAdapter.sanitizeContext === 'function') {
                result = await ctxAdapter.sanitizeContext(result);
            }
            else if (typeof ctxAdapter.provideContext === 'function') {
                result = await ctxAdapter.provideContext(Array.from(result.keys()));
            }
        }
        return result;
    }
}
exports.AdapterRegistry = AdapterRegistry;
//# sourceMappingURL=registry.js.map