"use strict";
/**
 * GitHub Copilot provider adapter
 * Uses Copilot Chat context provider API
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
exports.CopilotAdapter = void 0;
const vscode = __importStar(require("vscode"));
const base_1 = require("./base");
class CopilotAdapter extends base_1.ProviderAdapter {
    id = 'copilot';
    name = 'GitHub Copilot';
    version = '1.0.0';
    disposable;
    async activate(_context) {
        // Try to register as Copilot Chat context provider
        // This wraps the real provider and sanitizes .env files
        this.disposable = vscode.workspace.onDidChangeTextDocument(e => {
            if (this.isEnvFile(e.document.uri)) {
                // Trigger re-sanitization
            }
        });
        // If Copilot exposes context provider registration:
        // vscode.extensions.getExtension('github.copilot-chat')?.exports?.registerContextProvider?.({
        //   provideContext: this.provideContext.bind(this)
        // });
    }
    async deactivate() {
        this.disposable?.dispose();
    }
    handlesProvider(providerId) {
        return providerId === 'copilot' || providerId === 'github-copilot';
    }
    async interceptRead(uri, content) {
        if (!this.isEnvFile(uri)) {
            return content;
        }
        return this.sanitizeContent(content);
    }
    isEnvFile(uri) {
        return uri.fsPath.endsWith('.env') ||
            uri.fsPath.includes('.env.') ||
            /\.env\.\w+$/.test(uri.fsPath);
    }
    /**
     * Provide context for Copilot Chat (if API available)
     */
    async provideContext(files) {
        const result = new Map();
        for (const file of files) {
            const uri = vscode.Uri.file(file);
            try {
                const content = await vscode.workspace.fs.readFile(uri);
                const text = Buffer.from(content).toString('utf8');
                if (this.isEnvFile(uri)) {
                    result.set(file, this.sanitizeContent(text));
                }
                else {
                    result.set(file, text);
                }
            }
            catch {
                // File not readable
            }
        }
        return result;
    }
}
exports.CopilotAdapter = CopilotAdapter;
//# sourceMappingURL=copilot.js.map