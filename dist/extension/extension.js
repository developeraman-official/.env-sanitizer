"use strict";
/**
 * VS Code Extension entry point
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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const sanitizer_1 = require("../core/sanitizer");
const provider_1 = require("./provider");
const watcher_1 = require("./watcher");
const commands_1 = require("./commands");
const config_1 = require("./config");
const logger_1 = require("../utils/logger");
const crypto_1 = require("../utils/crypto");
let sanitizer;
let previewProvider;
let watcher;
let commandManager;
let configManager;
async function activate(context) {
    logger_1.logger.info('Activating env-sanitizer extension');
    // Initialize configuration
    configManager = new config_1.ConfigManager();
    logger_1.logger.setLevel(configManager.getConfig().logLevel);
    // Generate deterministic seed for this session
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '';
    const sessionId = (0, crypto_1.generateSessionId)();
    const seed = (0, crypto_1.generateSeed)(workspaceRoot, sessionId);
    // Initialize core sanitizer
    sanitizer = new sanitizer_1.Sanitizer({
        ...configManager.getConfig(),
        seed
    });
    // Initialize UI components
    previewProvider = new provider_1.PreviewProvider(sanitizer);
    watcher = new watcher_1.EnvFileWatcher(sanitizer, previewProvider);
    commandManager = new commands_1.CommandManager(sanitizer, previewProvider, configManager);
    // Register tree view
    vscode.window.registerTreeDataProvider('envSanitizer.preview', previewProvider);
    // Register commands
    commandManager.registerCommands(context);
    // Register configuration change listener
    configManager.onChange(() => {
        sanitizer.configure(configManager.getConfig());
        logger_1.logger.setLevel(configManager.getConfig().logLevel);
        // Refresh all files
        commandManager['refresh']();
    });
    // Initial scan
    await scanWorkspace();
    // Register disposal
    context.subscriptions.push({ dispose: () => watcher.dispose() }, { dispose: () => logger_1.logger.info('Extension deactivated') });
    logger_1.logger.info('env-sanitizer extension activated');
}
function deactivate() {
    logger_1.logger.info('Deactivating env-sanitizer extension');
    watcher?.dispose();
}
async function scanWorkspace() {
    const files = await findEnvFiles();
    const results = new Map();
    for (const [path, content] of files) {
        const result = sanitizer.sanitize(content);
        results.set(path, result.entries);
    }
    previewProvider.refresh(results);
    logger_1.logger.info('Workspace scan complete', { fileCount: files.size });
}
async function findEnvFiles() {
    const files = new Map();
    const uris = await vscode.workspace.findFiles('**/.env*', '**/node_modules/**');
    for (const uri of uris) {
        try {
            const content = await vscode.workspace.fs.readFile(uri);
            files.set(uri.fsPath, Buffer.from(content).toString('utf8'));
        }
        catch (err) {
            logger_1.logger.error('Failed to read .env file', { path: uri.fsPath, error: String(err) });
        }
    }
    return files;
}
//# sourceMappingURL=extension.js.map