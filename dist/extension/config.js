"use strict";
/**
 * Configuration management for VS Code extension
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
exports.configManager = exports.ConfigManager = void 0;
const vscode = __importStar(require("vscode"));
const types_1 = require("../core/types");
const CONFIG_SECTION = 'envSanitizer';
class ConfigManager {
    config;
    onChangeCallbacks = [];
    constructor() {
        this.config = this.loadConfig();
        this.registerConfigurationListener();
    }
    loadConfig() {
        const vsConfig = vscode.workspace.getConfiguration(CONFIG_SECTION);
        return {
            enabled: vsConfig.get('enabled', types_1.DEFAULT_CONFIG.enabled),
            providers: vsConfig.get('providers', types_1.DEFAULT_CONFIG.providers),
            customPatterns: vsConfig.get('customPatterns', types_1.DEFAULT_CONFIG.customPatterns),
            allowlistKeys: vsConfig.get('allowlistKeys', types_1.DEFAULT_CONFIG.allowlistKeys),
            allowlistDomains: vsConfig.get('allowlistDomains', types_1.DEFAULT_CONFIG.allowlistDomains),
            logLevel: vsConfig.get('logLevel', types_1.DEFAULT_CONFIG.logLevel),
            autoRefresh: vsConfig.get('autoRefresh', types_1.DEFAULT_CONFIG.autoRefresh)
        };
    }
    registerConfigurationListener() {
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration(CONFIG_SECTION)) {
                const oldConfig = this.config;
                this.config = this.loadConfig();
                this.notifyChange(oldConfig);
            }
        });
    }
    notifyChange(_oldConfig) {
        for (const callback of this.onChangeCallbacks) {
            try {
                callback();
            }
            catch (err) {
                console.error('[env-sanitizer] Config change callback error:', err);
            }
        }
    }
    onChange(callback) {
        this.onChangeCallbacks.push(callback);
    }
    getConfig() {
        return { ...this.config };
    }
    get(key) {
        return this.config[key];
    }
    async set(key, value) {
        const vsConfig = vscode.workspace.getConfiguration(CONFIG_SECTION);
        await vsConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
    }
    isEnabled() {
        return this.config.enabled;
    }
    getProviders() {
        return this.config.providers;
    }
}
exports.ConfigManager = ConfigManager;
exports.configManager = new ConfigManager();
//# sourceMappingURL=config.js.map