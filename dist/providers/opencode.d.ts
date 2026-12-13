/**
 * OpenCode provider adapter
 */
import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
export declare class OpenCodeAdapter extends ProviderAdapter {
    readonly id = "opencode";
    readonly name = "OpenCode";
    readonly version = "1.0.0";
    private disposable;
    activate(_context: vscode.ExtensionContext): Promise<void>;
    deactivate(): Promise<void>;
    handlesProvider(providerId: string): boolean;
    interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    private isEnvFile;
    /**
     * Context filter for OpenCode
     */
    filterContext(files: Map<string, string>): Promise<Map<string, string>>;
}
//# sourceMappingURL=opencode.d.ts.map