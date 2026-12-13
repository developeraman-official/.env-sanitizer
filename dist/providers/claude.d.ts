/**
 * Claude Code provider adapter
 * Intercepts context reads via VS Code extension API
 */
import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
export declare class ClaudeAdapter extends ProviderAdapter {
    readonly id = "claude";
    readonly name = "Claude Code";
    readonly version = "1.0.0";
    private disposable;
    activate(_context: vscode.ExtensionContext): Promise<void>;
    deactivate(): Promise<void>;
    handlesProvider(providerId: string): boolean;
    interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    private isEnvFile;
    /**
     * Context filter for Claude Code (if API available)
     */
    filterContext(files: Map<string, string>): Promise<Map<string, string>>;
}
//# sourceMappingURL=claude.d.ts.map