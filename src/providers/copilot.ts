/**
 * GitHub Copilot provider adapter
 * Uses Copilot Chat context provider API
 */

import * as vscode from 'vscode';
import { ProviderAdapter } from './base';

export class CopilotAdapter extends ProviderAdapter {
  readonly id = 'copilot';
  readonly name = 'GitHub Copilot';
  readonly version = '1.0.0';

  private disposable: vscode.Disposable | undefined;

  async activate(_context: vscode.ExtensionContext): Promise<void> {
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

  async deactivate(): Promise<void> {
    this.disposable?.dispose();
  }

  handlesProvider(providerId: string): boolean {
    return providerId === 'copilot' || providerId === 'github-copilot';
  }

  async interceptRead(uri: vscode.Uri, content: string): Promise<string> {
    if (!this.isEnvFile(uri)) {
      return content;
    }
    return this.sanitizeContent(content);
  }

  private isEnvFile(uri: vscode.Uri): boolean {
    return uri.fsPath.endsWith('.env') ||
           uri.fsPath.includes('.env.') ||
           /\.env\.\w+$/.test(uri.fsPath);
  }

  /**
   * Provide context for Copilot Chat (if API available)
   */
  async provideContext(files: string[]): Promise<Map<string, string>> {
    const result = new Map<string, string>();
    for (const file of files) {
      const uri = vscode.Uri.file(file);
      try {
        const content = await vscode.workspace.fs.readFile(uri);
        const text = Buffer.from(content).toString('utf8');
        if (this.isEnvFile(uri)) {
          result.set(file, this.sanitizeContent(text));
        } else {
          result.set(file, text);
        }
      } catch {
        // File not readable
      }
    }
    return result;
  }
}