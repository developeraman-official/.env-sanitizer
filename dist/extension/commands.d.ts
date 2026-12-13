/**
 * Command implementations for VS Code extension
 */
import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
import { PreviewProvider } from './provider';
import { ConfigManager } from './config';
export declare class CommandManager {
    private sanitizer;
    private previewProvider;
    private configManager;
    constructor(sanitizer: Sanitizer, previewProvider: PreviewProvider, configManager: ConfigManager);
    registerCommands(context: vscode.ExtensionContext): void;
    private preview;
    private findEnvFiles;
    private showDiff;
    private audit;
    private toggle;
    private refresh;
    private ciCheck;
}
//# sourceMappingURL=commands.d.ts.map