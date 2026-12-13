"use strict";
/**
 * Command implementations for VS Code extension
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
exports.CommandManager = void 0;
const vscode = __importStar(require("vscode"));
const logger_1 = require("../utils/logger");
class CommandManager {
    sanitizer;
    previewProvider;
    configManager;
    constructor(sanitizer, previewProvider, configManager) {
        this.sanitizer = sanitizer;
        this.previewProvider = previewProvider;
        this.configManager = configManager;
    }
    registerCommands(context) {
        context.subscriptions.push(vscode.commands.registerCommand('envSanitizer.preview', () => this.preview()), vscode.commands.registerCommand('envSanitizer.audit', () => this.audit()), vscode.commands.registerCommand('envSanitizer.toggle', () => this.toggle()), vscode.commands.registerCommand('envSanitizer.refresh', () => this.refresh()), vscode.commands.registerCommand('envSanitizer.ciCheck', () => this.ciCheck()));
    }
    async preview() {
        const files = await this.findEnvFiles();
        if (files.size === 0) {
            vscode.window.showInformationMessage('No .env files found in workspace');
            return;
        }
        const results = new Map();
        for (const [path, content] of files) {
            const result = this.sanitizer.sanitize(content);
            results.set(path, {
                original: content,
                sanitized: result.content,
                stats: result.stats
            });
        }
        // Show diff in editor
        await this.showDiff(results);
    }
    async findEnvFiles() {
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
    async showDiff(results) {
        for (const [path, { sanitized, stats }] of results) {
            const doc = await vscode.workspace.openTextDocument({
                content: `# Sanitized: ${path}\n# Stats: ${JSON.stringify(stats)}\n\n${sanitized}`,
                language: 'dotenv'
            });
            await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside });
        }
    }
    async audit() {
        const files = await this.findEnvFiles();
        const findings = [];
        for (const [path, content] of files) {
            const result = this.sanitizer.sanitize(content);
            for (const [key] of result.secretMap) {
                findings.push({
                    file: path,
                    key,
                    type: 'secret'
                });
            }
        }
        if (findings.length === 0) {
            vscode.window.showInformationMessage('No secrets found in .env files');
            return;
        }
        // Show report
        const report = findings.map(f => `${f.file}: ${f.key} (${f.type})`).join('\n');
        const doc = await vscode.workspace.openTextDocument({
            content: `# Secret Audit Report\n\n${report}\n\nTotal findings: ${findings.length}`,
            language: 'markdown'
        });
        await vscode.window.showTextDocument(doc);
    }
    async toggle() {
        const current = this.configManager.getConfig().enabled;
        await this.configManager.set('enabled', !current);
        vscode.window.showInformationMessage(`Env Sanitizer ${!current ? 'enabled' : 'disabled'}`);
    }
    async refresh() {
        const files = await this.findEnvFiles();
        const results = new Map();
        for (const [path, content] of files) {
            const result = this.sanitizer.sanitize(content);
            results.set(path, result.entries);
        }
        this.previewProvider.refresh(results);
        vscode.window.showInformationMessage('Sanitizer refreshed');
    }
    async ciCheck() {
        const files = await this.findEnvFiles();
        let hasSecrets = false;
        const issues = [];
        for (const [path, content] of files) {
            const result = this.sanitizer.sanitize(content);
            if (result.stats.sanitizedCount > 0) {
                hasSecrets = true;
                issues.push(`${path}: ${result.stats.sanitizedCount} secrets would be exposed`);
            }
        }
        if (hasSecrets) {
            const message = `CI Check FAILED: ${issues.join('; ')}`;
            vscode.window.showErrorMessage(message);
            throw new Error(message);
        }
        else {
            vscode.window.showInformationMessage('CI Check PASSED: No secrets would be exposed');
        }
    }
}
exports.CommandManager = CommandManager;
//# sourceMappingURL=commands.js.map