/**
 * Configuration management for VS Code extension
 */
import { SanitizerConfig } from '../core/types';
export declare class ConfigManager {
    private config;
    private onChangeCallbacks;
    constructor();
    private loadConfig;
    private registerConfigurationListener;
    private notifyChange;
    onChange(callback: () => void): void;
    getConfig(): SanitizerConfig;
    get<T>(key: keyof SanitizerConfig): T;
    set<T>(key: keyof SanitizerConfig, value: T): Promise<void>;
    isEnabled(): boolean;
    getProviders(): string[];
}
export declare const configManager: ConfigManager;
//# sourceMappingURL=config.d.ts.map