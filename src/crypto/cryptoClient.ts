import {
  CryptoDecryptionError,
  CryptoValidationError,
  decrypt,
  encrypt,
  type EncryptionMethodId,
  type KeyMode,
} from './cryptoService';
import type { CryptoWorkerPayload, CryptoWorkerResponse } from './cryptoWorker';

interface PendingTask {
  resolve: (value: string) => void;
  reject: (reason: Error) => void;
}

let workerInstance: Worker | null = null;
let workerFailed = false;
let nextRequestId = 1;
const pendingTasks = new Map<number, PendingTask>();

function rejectAllPending(reason: Error): void {
  for (const [, task] of pendingTasks) {
    task.reject(reason);
  }
  pendingTasks.clear();
}

function getWorker(): Worker | null {
  if (workerFailed || typeof Worker === 'undefined') {
    return null;
  }
  if (!workerInstance) {
    try {
      const worker = new Worker(new URL('./cryptoWorker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<CryptoWorkerResponse>) => {
        const res = event.data;
        const task = pendingTasks.get(res.id);
        if (!task) return;
        pendingTasks.delete(res.id);
        if (res.ok) {
          task.resolve(res.result);
        } else if (res.errorType === 'validation') {
          task.reject(new CryptoValidationError(res.message));
        } else if (res.errorType === 'decryption') {
          task.reject(new CryptoDecryptionError(res.message));
        } else {
          task.reject(new Error(res.message));
        }
      };
      const handleWorkerFailure = () => {
        workerFailed = true;
        worker.terminate();
        workerInstance = null;
        rejectAllPending(new Error('Background worker unavailable; retrying locally.'));
      };
      worker.onerror = handleWorkerFailure;
      worker.onmessageerror = handleWorkerFailure;
      workerInstance = worker;
    } catch {
      workerFailed = true;
      return null;
    }
  }
  return workerInstance;
}

function yieldOneFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(resolve, 0));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

async function runInWorkerOrFallback(
  req: CryptoWorkerPayload,
  fallback: () => Promise<string>,
): Promise<string> {
  const worker = getWorker();
  if (!worker) {
    await yieldOneFrame();
    return fallback();
  }

  const id = nextRequestId++;
  try {
    return await new Promise<string>((resolve, reject) => {
      pendingTasks.set(id, { resolve, reject });
      worker.postMessage({ ...req, id });
    });
  } catch (err) {
    // If worker crashed during boot/message delivery, seamlessly fall back to main thread
    if (workerFailed && !(err instanceof CryptoValidationError) && !(err instanceof CryptoDecryptionError)) {
      await yieldOneFrame();
      return fallback();
    }
    throw err;
  }
}

export function encryptOffThread(
  plainText: string,
  keyOrPassphrase: string,
  methodId: EncryptionMethodId,
  keyMode: KeyMode,
): Promise<string> {
  return runInWorkerOrFallback(
    { type: 'encrypt', plainText, keyOrPassphrase, methodId, keyMode },
    () => encrypt(plainText, keyOrPassphrase, methodId, keyMode),
  );
}

export function decryptOffThread(cipherText: string, keyOrPassphrase: string): Promise<string> {
  return runInWorkerOrFallback(
    { type: 'decrypt', cipherText, keyOrPassphrase },
    () => decrypt(cipherText, keyOrPassphrase),
  );
}
