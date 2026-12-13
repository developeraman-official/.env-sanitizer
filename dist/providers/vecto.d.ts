/**
 * Vecto Coder provider adapter
 * Native integration via Vecto Coder skill API
 */
import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
export declare class VectoAdapter extends ProviderAdapter {
    readonly id = "vecto";
    readonly name = "Vecto Coder";
    readonly version = "1.0.0";
    private disposable;
    activate(_context: vscode.ExtensionContext): Promise<void>;
    deactivate(): Promise<void>;
    handlesProvider(providerId: string): boolean;
    interceptRead(uri: vscode.Uri, content: string): Promise<string>;
    private isEnvFile;
    /**
     * Sanitize context for Vecto Coder
     */
    sanitizeContext(files: Map<string, string>): Promise<Map<string, string>>;
}
//# sourceMappingURL=vecto.d.ts.map