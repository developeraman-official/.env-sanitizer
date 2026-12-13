"use strict";
/**
 * Structured logger for extension
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
class Logger {
    level = 'info';
    levels = {
        debug: 0,
        info: 1,
        warn: 2,
        error: 3
    };
    setLevel(level) {
        this.level = level;
    }
    shouldLog(level) {
        return this.levels[level] >= this.levels[this.level];
    }
    log(level, message, context) {
        if (!this.shouldLog(level))
            return;
        // In extension host, use console
        const prefix = `[env-sanitizer:${level}]`;
        switch (level) {
            case 'debug':
                console.debug(prefix, message, context ?? '');
                break;
            case 'info':
                console.info(prefix, message, context ?? '');
                break;
            case 'warn':
                console.warn(prefix, message, context ?? '');
                break;
            case 'error':
                console.error(prefix, message, context ?? '');
                break;
        }
    }
    debug(message, context) {
        this.log('debug', message, context);
    }
    info(message, context) {
        this.log('info', message, context);
    }
    warn(message, context) {
        this.log('warn', message, context);
    }
    error(message, context) {
        this.log('error', message, context);
    }
}
exports.logger = new Logger();
//# sourceMappingURL=logger.js.map