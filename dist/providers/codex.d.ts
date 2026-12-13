/**
 * OpenAI Codex provider adapter
 */
import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
export declare class CodexAdapter extends ProviderAdapter {
    readonly id = "codex";
    readonly name = "OpenAI Codex";
    readonly version = "1.0.0";
    private disposable;
    activate(_context: vscode.ExtensionContext): Promise<void>;
    deactivate(): Promise<void>;
    handlesProvider(providerId: string): boolean;
    interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    private isEnvFile;
    /**
     * Context filter for Codex (if API available)
     */
    filterContext(files: Map<string, string>): Promise<Map<string, string>>;
}
//# sourceMappingURL=codex.d.ts.map