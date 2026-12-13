"use strict";
/**
 * Tree view provider for sanitized .env preview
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
exports.PreviewProvider = void 0;
const vscode = __importStar(require("vscode"));
class PreviewProvider {
    files = new Map();
    constructor(_sanitizer) {
        // Sanitizer reference kept for future use
    }
    refresh(files) {
        this.files = files;
        this._onDidChangeTreeData.fire(undefined);
    }
    _onDidChangeTreeData = new vscode.EventEmitter();
    onDidChangeTreeData = this._onDidChangeTreeData.event;
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            // Root level: show files
            return Promise.resolve(Array.from(this.files.entries()).map(([path, entries]) => new EnvTreeItem(path, vscode.TreeItemCollapsibleState.Collapsed, 'file', entries)));
        }
        // File level: show entries
        if (element.contextValue === 'file' && element.entries) {
            return Promise.resolve(element.entries.map(entry => new EnvTreeItem(`${entry.key}=${entry.value}`, vscode.TreeItemCollapsibleState.None, 'entry', undefined, entry)));
        }
        return Promise.resolve([]);
    }
}
exports.PreviewProvider = PreviewProvider;
class EnvTreeItem extends vscode.TreeItem {
    entries;
    originalEntry;
    constructor(label, collapsibleState, contextValue, entries, originalEntry) {
        super(label, collapsibleState);
        this.contextValue = contextValue;
        this.entries = entries;
        this.originalEntry = originalEntry;
        if (contextValue === 'entry' && originalEntry) {
            this.tooltip = `Original: ${originalEntry.key}=*** (sanitized)`;
            this.iconPath = new vscode.ThemeIcon('key');
        }
        else if (contextValue === 'file') {
            this.iconPath = new vscode.ThemeIcon('file');
        }
    }
}
//# sourceMappingURL=provider.js.map