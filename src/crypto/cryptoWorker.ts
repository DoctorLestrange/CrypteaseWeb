import {
  CryptoDecryptionError,
  CryptoValidationError,
  decrypt,
  encrypt,
  type EncryptionMethodId,
  type KeyMode,
} from './cryptoService';

export type CryptoWorkerPayload =
  | {
      type: 'encrypt';
      plainText: string;
      keyOrPassphrase: string;
      methodId: EncryptionMethodId;
      keyMode: KeyMode;
    }
  | {
      type: 'decrypt';
      cipherText: string;
      keyOrPassphrase: string;
    };

export type CryptoWorkerRequest = CryptoWorkerPayload & { id: number };

export type CryptoWorkerResponse =
  | { id: number; ok: true; result: string }
  | {
      id: number;
      ok: false;
      errorType: 'validation' | 'decryption' | 'generic';
      message: string;
    };

self.onmessage = async (event: MessageEvent<CryptoWorkerRequest>) => {
  const req = event.data;
  try {
    const result =
      req.type === 'encrypt'
        ? await encrypt(req.plainText, req.keyOrPassphrase, req.methodId, req.keyMode)
        : await decrypt(req.cipherText, req.keyOrPassphrase);

    const response: CryptoWorkerResponse = { id: req.id, ok: true, result };
    self.postMessage(response);
  } catch (err) {
    let errorType: 'validation' | 'decryption' | 'generic' = 'generic';
    if (err instanceof CryptoValidationError) {
      errorType = 'validation';
    } else if (err instanceof CryptoDecryptionError) {
      errorType = 'decryption';
    }
    const message = err instanceof Error ? err.message : 'Cryptographic operation failed.';
    const response: CryptoWorkerResponse = { id: req.id, ok: false, errorType, message };
    self.postMessage(response);
  }
};
