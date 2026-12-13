/**
 * Provider adapter registry
 */

import * as vscode from 'vscode';
import { ProviderAdapter } from './base';
import { Sanitizer } from '../core/sanitizer';
import { ClaudeAdapter } from './claude';
import { CodexAdapter } from './codex';
import { CopilotAdapter } from './copilot';
import { VectoAdapter } from './vecto';
import { OpenCodeAdapter } from './opencode';

/** Common interface for context filtering methods */
interface ContextFilterAdapter {
  filterContext?(files: Map<string, string>): Promise<Map<string, string>>;
  sanitizeContext?(files: Map<string, string>): Promise<Map<string, string>>;
  provideContext?(files: string[]): Promise<Map<string, string>>;
}

export class AdapterRegistry {
  private adapters: Map<string, ProviderAdapter> = new Map();
  private enabledProviders: Set<string> = new Set();

  constructor(sanitizer: Sanitizer, enabledProviders: string[]) {
    this.registerBuiltinAdapters(sanitizer);
    this.setEnabledProviders(enabledProviders);
  }

  private registerBuiltinAdapters(sanitizer: Sanitizer): void {
    this.register(new ClaudeAdapter(sanitizer));
    this.register(new CodexAdapter(sanitizer));
    this.register(new CopilotAdapter(sanitizer));
    this.register(new VectoAdapter(sanitizer));
    this.register(new OpenCodeAdapter(sanitizer));
  }

  register(adapter: ProviderAdapter): void {
    this.adapters.set(adapter.id, adapter);
  }

  get(id: string): ProviderAdapter | undefined {
    return this.adapters.get(id);
  }

  getAll(): ProviderAdapter[] {
    return Array.from(this.adapters.values());
  }

  getEnabled(): ProviderAdapter[] {
    return this.getAll().filter(a => this.enabledProviders.has(a.id));
  }

  setEnabledProviders(providers: string[]): void {
    this.enabledProviders = new Set(providers);
  }

  async activateAll(context: vscode.ExtensionContext): Promise<void> {
    await Promise.all(this.getEnabled().map(a => a.activate(context)));
  }

  async deactivateAll(): Promise<void> {
    await Promise.all(this.getAll().map(a => a.deactivate()));
  }

  /**
   * Intercept file read for all enabled providers
   * Returns sanitized content if any provider handles it
   */
  async interceptRead(uri: vscode.Uri, content: string): Promise<string> {
    for (const adapter of this.getEnabled()) {
      if (adapter.handlesProvider(adapter.id)) {
        return adapter.interceptRead(uri, content);
      }
    }
    return content;
  }

  /**
   * Sanitize context for all enabled providers
   */
  async sanitizeContext(files: Map<string, string>): Promise<Map<string, string>> {
    let result = files;
    for (const adapter of this.getEnabled()) {
      const ctxAdapter = adapter as ContextFilterAdapter;
      if (typeof ctxAdapter.filterContext === 'function') {
        result = await ctxAdapter.filterContext(result);
      } else if (typeof ctxAdapter.sanitizeContext === 'function') {
        result = await ctxAdapter.sanitizeContext(result);
      } else if (typeof ctxAdapter.provideContext === 'function') {
        result = await ctxAdapter.provideContext(Array.from(result.keys()));
      }
    }
    return result;
  }
}