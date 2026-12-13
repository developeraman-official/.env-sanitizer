/**
 * Base provider adapter interface
 */
import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
export declare abstract class ProviderAdapter {
    protected sanitizer: Sanitizer;
    constructor(sanitizer: Sanitizer);
    abstract readonly id: string;
    abstract readonly name: string;
    abstract readonly version: string;
    /**
     * Called when provider requests file content
     * Implementations should intercept and return sanitized content
     */
    abstract interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    /**
     * Called on extension activation
     */
    abstract activate(context: vscode.ExtensionContext): Promise<void>;
    /**
     * Called on deactivation
     */
    abstract deactivate(): Promise<void>;
    /**
     * Check if this adapter handles the given provider
     */
    abstract handlesProvider(providerId: string): boolean;
    /**
     * Sanitize content using core sanitizer
     */
    protected sanitizeContent(content: string): string;
}
export interface ProviderContext {
    providerId: string;
    workspaceRoot: string;
    config: vscode.WorkspaceConfiguration;
}
//# sourceMappingURL=base.d.ts.map