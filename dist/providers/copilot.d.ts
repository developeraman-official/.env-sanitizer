/**
 * GitHub Copilot provider adapter
 * Uses Copilot Chat context provider API
 */
import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
export declare class CopilotAdapter extends ProviderAdapter {
    readonly id = "copilot";
    readonly name = "GitHub Copilot";
    readonly version = "1.0.0";
    private disposable;
    activate(_context: vscode.ExtensionContext): Promise<void>;
    deactivate(): Promise<void>;
    handlesProvider(providerId: string): boolean;
    interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    private isEnvFile;
    /**
     * Provide context for Copilot Chat (if API available)
     */
    provideContext(files: string[]): Promise<Map<string, string>>;
}
//# sourceMappingURL=copilot.d.ts.map