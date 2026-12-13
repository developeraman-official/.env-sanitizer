"use strict";
/**
 * File system watcher for .env files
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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnvFileWatcher = void 0;
const vscode = __importStar(require("vscode"));
const logger_1 = require("../utils/logger");
class EnvFileWatcher {
    watcher;
    sanitizer;
    previewProvider;
    debounceTimers = new Map();
    DEBOUNCE_MS = 300;
    constructor(sanitizer, previewProvider) {
        this.sanitizer = sanitizer;
        this.previewProvider = previewProvider;
        this.watcher = vscode.workspace.createFileSystemWatcher('**/.env*');
        this.registerListeners();
    }
    registerListeners() {
        this.watcher.onDidChange(uri => this.debouncedRefresh(uri));
        this.watcher.onDidCreate(uri => this.debouncedRefresh(uri));
        this.watcher.onDidDelete(uri => this.handleDelete(uri));
    }
    debouncedRefresh(uri) {
        const key = uri.fsPath;
        const existing = this.debounceTimers.get(key);
        if (existing) {
            clearTimeout(existing);
        }
        const timer = setTimeout(() => {
            this.refreshFile(uri);
            this.debounceTimers.delete(key);
        }, this.DEBOUNCE_MS);
        this.debounceTimers.set(key, timer);
    }
    async refreshFile(uri) {
        try {
            const content = await vscode.workspace.fs.readFile(uri);
            const text = Buffer.from(content).toString('utf8');
            const result = this.sanitizer.sanitize(text);
            const files = new Map();
            files.set(uri.fsPath, result.entries);
            this.previewProvider.refresh(files);
            logger_1.logger.debug('Refreshed .env file', { path: uri.fsPath, stats: result.stats });
        }
        catch (err) {
            logger_1.logger.error('Failed to refresh .env file', { path: uri.fsPath, error: String(err) });
        }
    }
    handleDelete(uri) {
        // File deleted - could clear from preview
        logger_1.logger.info('.env file deleted', { path: uri.fsPath });
    }
    dispose() {
        for (const timer of this.debounceTimers.values()) {
            clearTimeout(timer);
        }
        this.debounceTimers.clear();
        this.watcher.dispose();
    }
}
exports.EnvFileWatcher = EnvFileWatcher;
//# sourceMappingURL=watcher.js.map