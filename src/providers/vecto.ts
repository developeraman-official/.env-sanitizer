/**
 * Vecto Coder provider adapter
 * Native integration via Vecto Coder skill API
 */

import * as vscode from 'vscode';
import { ProviderAdapter } from './base';

export class VectoAdapter extends ProviderAdapter {
  readonly id = 'vecto';
  readonly name = 'Vecto Coder';
  readonly version = '1.0.0';

  private disposable: vscode.Disposable | undefined;

  async activate(_context: vscode.ExtensionContext): Promise<void> {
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

  async deactivate(): Promise<void> {
    this.disposable?.dispose();
  }

  handlesProvider(providerId: string): boolean {
    return providerId === 'vecto' || providerId === 'vecto-coder';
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
   * Sanitize context for Vecto Coder
   */
  async sanitizeContext(files: Map<string, string>): Promise<Map<string, string>> {
    const result = new Map<string, string>();
    for (const [path, content] of files) {
      if (this.isEnvFile(vscode.Uri.file(path))) {
        result.set(path, this.sanitizeContent(content));
      } else {
        result.set(path, content);
      }
    }
    return result;
  }
}