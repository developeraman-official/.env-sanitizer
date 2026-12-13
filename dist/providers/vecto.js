"use strict";
/**
 * Vecto Coder provider adapter
 * Native integration via Vecto Coder skill API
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
exports.VectoAdapter = void 0;
const vscode = __importStar(require("vscode"));
const base_1 = require("./base");
class VectoAdapter extends base_1.ProviderAdapter {
    id = 'vecto';
    name = 'Vecto Coder';
    version = '1.0.0';
    disposable;
    async activate(_context) {
        // Vecto Coder native integration
        // Registers as a context sanitizer skill
        this.disposable = vscode.workspace.onDidChangeTextDocument(e => {
            if (this.isEnvFile(e.document.uri)) {
                // Trigger re-sanitization
            }
        });
        // Emit event for Vecto Coder skill system
        // vscode.commands.executeCommand('vecto.skill.register', 'env-sanitizer', {
        //   sanitize: this.sanitizeContent.bind(this)
        // });
    }
    async deactivate() {
        this.disposable?.dispose();
    }
    handlesProvider(providerId) {
        return providerId === 'vecto' || providerId === 'vecto-coder';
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
     * Sanitize context for Vecto Coder
     */
    async sanitizeContext(files) {
        const result = new Map();
        for (const [path, content] of files) {
            if (this.isEnvFile(vscode.Uri.file(path))) {
                result.set(path, this.sanitizeContent(content));
            }
            else {
                result.set(path, content);
            }
        }
        return result;
    }
}
exports.VectoAdapter = VectoAdapter;
//# sourceMappingURL=vecto.js.map