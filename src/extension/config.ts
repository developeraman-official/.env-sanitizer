/**
 * Configuration management for VS Code extension
 */

import * as vscode from 'vscode';
import { SanitizerConfig, DEFAULT_CONFIG, CustomPattern } from '../core/types';

const CONFIG_SECTION = 'envSanitizer';

export class ConfigManager {
  private config: SanitizerConfig;
  private onChangeCallbacks: (() => void)[] = [];

  constructor() {
    this.config = this.loadConfig();
    this.registerConfigurationListener();
  }

  private loadConfig(): SanitizerConfig {
    const vsConfig = vscode.workspace.getConfiguration(CONFIG_SECTION);

    return {
      enabled: vsConfig.get<boolean>('enabled', DEFAULT_CONFIG.enabled),
      providers: vsConfig.get<string[]>('providers', DEFAULT_CONFIG.providers),
      customPatterns: vsConfig.get<CustomPattern[]>('customPatterns', DEFAULT_CONFIG.customPatterns),
      allowlistKeys: vsConfig.get<string[]>('allowlistKeys', DEFAULT_CONFIG.allowlistKeys),
      allowlistDomains: vsConfig.get<string[]>('allowlistDomains', DEFAULT_CONFIG.allowlistDomains),
      logLevel: vsConfig.get<'debug' | 'info' | 'warn' | 'error'>('logLevel', DEFAULT_CONFIG.logLevel),
      autoRefresh: vsConfig.get<boolean>('autoRefresh', DEFAULT_CONFIG.autoRefresh)
    };
  }

  private registerConfigurationListener(): void {
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration(CONFIG_SECTION)) {
        const oldConfig = this.config;
        this.config = this.loadConfig();
        this.notifyChange(oldConfig);
      }
    });
  }

  private notifyChange(_oldConfig: SanitizerConfig): void {
    for (const callback of this.onChangeCallbacks) {
      try {
        callback();
      } catch (err) {
        console.error('[env-sanitizer] Config change callback error:', err);
      }
    }
  }

  onChange(callback: () => void): void {
    this.onChangeCallbacks.push(callback);
  }

  getConfig(): SanitizerConfig {
    return { ...this.config };
  }

  get<T>(key: keyof SanitizerConfig): T {
    return this.config[key] as T;
  }

  async set<T>(key: keyof SanitizerConfig, value: T): Promise<void> {
    const vsConfig = vscode.workspace.getConfiguration(CONFIG_SECTION);
    await vsConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
  }

  isEnabled(): boolean {
    return this.config.enabled;
  }

  getProviders(): string[] {
    return this.config.providers;
  }
}

export const configManager = new ConfigManager();