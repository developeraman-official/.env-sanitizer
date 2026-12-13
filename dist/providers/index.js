"use strict";
/**
 * Provider adapters public API
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenCodeAdapter = exports.VectoAdapter = exports.CopilotAdapter = exports.CodexAdapter = exports.ClaudeAdapter = exports.AdapterRegistry = exports.ProviderAdapter = void 0;
__exportStar(require("./base"), exports);
var base_1 = require("./base");
Object.defineProperty(exports, "ProviderAdapter", { enumerable: true, get: function () { return base_1.ProviderAdapter; } });
var registry_1 = require("./registry");
Object.defineProperty(exports, "AdapterRegistry", { enumerable: true, get: function () { return registry_1.AdapterRegistry; } });
var claude_1 = require("./claude");
Object.defineProperty(exports, "ClaudeAdapter", { enumerable: true, get: function () { return claude_1.ClaudeAdapter; } });
var codex_1 = require("./codex");
Object.defineProperty(exports, "CodexAdapter", { enumerable: true, get: function () { return codex_1.CodexAdapter; } });
var copilot_1 = require("./copilot");
Object.defineProperty(exports, "CopilotAdapter", { enumerable: true, get: function () { return copilot_1.CopilotAdapter; } });
var vecto_1 = require("./vecto");
Object.defineProperty(exports, "VectoAdapter", { enumerable: true, get: function () { return vecto_1.VectoAdapter; } });
var opencode_1 = require("./opencode");
Object.defineProperty(exports, "OpenCodeAdapter", { enumerable: true, get: function () { return opencode_1.OpenCodeAdapter; } });
//# sourceMappingURL=index.js.map