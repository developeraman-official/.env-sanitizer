/**
 * Tree view provider for sanitized .env preview
 */
import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
import { ParsedEntry } from '../core/types';
export declare class PreviewProvider implements vscode.TreeDataProvider<EnvTreeItem> {
    private files;
    constructor(_sanitizer: Sanitizer);
    refresh(files: Map<string, ParsedEntry[]>): void;
    private _onDidChangeTreeData;
    readonly onDidChangeTreeData: vscode.Event<EnvTreeItem | undefined | null | void>;
    getTreeItem(element: EnvTreeItem): vscode.TreeItem;
    getChildren(element?: EnvTreeItem): Thenable<EnvTreeItem[]>;
}
declare class EnvTreeItem extends vscode.TreeItem {
    entries?: ParsedEntry[];
    originalEntry?: ParsedEntry;
    constructor(label: string, collapsibleState: vscode.TreeItemCollapsibleState, contextValue: string, entries?: ParsedEntry[], originalEntry?: ParsedEntry);
}
export {};
//# sourceMappingURL=provider.d.ts.map