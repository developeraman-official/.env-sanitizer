"use strict";
/**
 * Core library public API
 * Pure TypeScript — no VS Code dependencies
 * Usable in CLI, CI, other editors, tests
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
exports.quickSanitize = exports.VERSION = exports.sanitizeEnv = exports.Sanitizer = exports.generateMock = exports.SeededRandom = exports.Generator = exports.detectSecret = exports.Detector = exports.serializeEntries = exports.parseEnvContent = void 0;
// Types
__exportStar(require("./types"), exports);
// Parser
var parser_1 = require("./parser");
Object.defineProperty(exports, "parseEnvContent", { enumerable: true, get: function () { return parser_1.parseEnvContent; } });
Object.defineProperty(exports, "serializeEntries", { enumerable: true, get: function () { return parser_1.serializeEntries; } });
// Detector
var detector_1 = require("./detector");
Object.defineProperty(exports, "Detector", { enumerable: true, get: function () { return detector_1.Detector; } });
Object.defineProperty(exports, "detectSecret", { enumerable: true, get: function () { return detector_1.detectSecret; } });
// Generator
var generator_1 = require("./generator");
Object.defineProperty(exports, "Generator", { enumerable: true, get: function () { return generator_1.Generator; } });
Object.defineProperty(exports, "SeededRandom", { enumerable: true, get: function () { return generator_1.SeededRandom; } });
Object.defineProperty(exports, "generateMock", { enumerable: true, get: function () { return generator_1.generateMock; } });
// Sanitizer (main API)
var sanitizer_1 = require("./sanitizer");
Object.defineProperty(exports, "Sanitizer", { enumerable: true, get: function () { return sanitizer_1.Sanitizer; } });
Object.defineProperty(exports, "sanitizeEnv", { enumerable: true, get: function () { return sanitizer_1.sanitizeEnv; } });
// Version
exports.VERSION = '0.1.0';
/**
 * Quick sanitize function for simple use cases
 */
var sanitizer_2 = require("./sanitizer");
Object.defineProperty(exports, "quickSanitize", { enumerable: true, get: function () { return sanitizer_2.sanitizeEnv; } });
//# sourceMappingURL=index.js.map