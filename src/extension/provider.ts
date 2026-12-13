/**
 * Tree view provider for sanitized .env preview
 */

import * as vscode from 'vscode';
import { Sanitizer } from '../core/sanitizer';
import { ParsedEntry } from '../core/types';

export class PreviewProvider implements vscode.TreeDataProvider<EnvTreeItem> {
  private files: Map<string, ParsedEntry[]> = new Map();

  constructor(_sanitizer: Sanitizer) {
    // Sanitizer reference kept for future use
  }

  refresh(files: Map<string, ParsedEntry[]>): void {
    this.files = files;
    this._onDidChangeTreeData.fire(undefined);
  }

  private _onDidChangeTreeData: vscode.EventEmitter<EnvTreeItem | undefined | null | void> = new vscode.EventEmitter<EnvTreeItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<EnvTreeItem | undefined | null | void> = this._onDidChangeTreeData.event;

  getTreeItem(element: EnvTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: EnvTreeItem): Thenable<EnvTreeItem[]> {
    if (!element) {
      // Root level: show files
      return Promise.resolve(
        Array.from(this.files.entries()).map(([path, entries]) =>
          new EnvTreeItem(
            path,
            vscode.TreeItemCollapsibleState.Collapsed,
            'file',
            entries
          )
        )
      );
    }

    // File level: show entries
    if (element.contextValue === 'file' && element.entries) {
      return Promise.resolve(
        element.entries.map(entry =>
          new EnvTreeItem(
            `${entry.key}=${entry.value}`,
            vscode.TreeItemCollapsibleState.None,
            'entry',
            undefined,
            entry
          )
        )
      );
    }

    return Promise.resolve([]);
  }
}

class EnvTreeItem extends vscode.TreeItem {
  entries?: ParsedEntry[];
  originalEntry?: ParsedEntry;

  constructor(
    label: string,
    collapsibleState: vscode.TreeItemCollapsibleState,
    contextValue: string,
    entries?: ParsedEntry[],
    originalEntry?: ParsedEntry
  ) {
    super(label, collapsibleState);
    this.contextValue = contextValue;
    this.entries = entries;
    this.originalEntry = originalEntry;

    if (contextValue === 'entry' && originalEntry) {
      this.tooltip = `Original: ${originalEntry.key}=*** (sanitized)`;
      this.iconPath = new vscode.ThemeIcon('key');
    } else if (contextValue === 'file') {
      this.iconPath = new vscode.ThemeIcon('file');
    }
  }
}