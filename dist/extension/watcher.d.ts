/**
 * File system watcher for .env files
 */
import { Sanitizer } from '../core/sanitizer';
import { PreviewProvider } from './provider';
export declare class EnvFileWatcher {
    private watcher;
    private sanitizer;
    private previewProvider;
    private debounceTimers;
    private readonly DEBOUNCE_MS;
    constructor(sanitizer: Sanitizer, previewProvider: PreviewProvider);
    private registerListeners;
    private debouncedRefresh;
    private refreshFile;
    private handleDelete;
    dispose(): void;
}
//# sourceMappingURL=watcher.d.ts.map