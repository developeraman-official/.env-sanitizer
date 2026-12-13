/**
 * Provider adapter registry
 */
import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
import { Sanitizer } from '../core/sanitizer';
export declare class AdapterRegistry {
    private adapters;
    private enabledProviders;
    constructor(sanitizer: Sanitizer, enabledProviders: string[]);
    private registerBuiltinAdapters;
    register(adapter: ProviderAdapter): void;
    get(id: string): ProviderAdapter | undefined;
    getAll(): ProviderAdapter[];
    getEnabled(): ProviderAdapter[];
    setEnabledProviders(providers: string[]): void;
    activateAll(context: vscode.ExtensionContext): Promise<void>;
    deactivateAll(): Promise<void>;
    /**
     * Intercept file read for all enabled providers
     * Returns sanitized content if any provider handles it
     */
    interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    /**
     * Sanitize context for all enabled providers
     */
    sanitizeContext(files: Map<string, string>): Promise<Map<string, string>>;
}
//# sourceMappingURL=registry.d.ts.map