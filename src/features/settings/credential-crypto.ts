import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const ENCRYPTION_VERSION = 1 as const;
const INITIALIZATION_VECTOR_BYTES = 12;
const MASTER_KEY_BYTES = 32;

type CredentialEnvironment = Record<string, string | undefined>;

export type EncryptedCredential = {
  encryptedSecret: string;
  initializationVector: string;
  authenticationTag: string;
  encryptionVersion: typeof ENCRYPTION_VERSION;
};

export class CredentialEncryptionConfigError extends Error {
  constructor() {
    super("个人凭据加密尚未正确配置。");
    this.name = "CredentialEncryptionConfigError";
  }
}

export class CredentialDecryptionError extends Error {
  constructor() {
    super("个人凭据无法解密。");
    this.name = "CredentialDecryptionError";
  }
}

function readMasterKey(environment: CredentialEnvironment) {
  const encoded = environment.USER_API_KEY_ENCRYPTION_KEY?.trim();
  if (!encoded) throw new CredentialEncryptionConfigError();

  const decoded = Buffer.from(encoded, "base64");
  const normalizedInput = encoded.replace(/=+$/u, "");
  const normalizedDecoded = decoded.toString("base64").replace(/=+$/u, "");

  if (decoded.length !== MASTER_KEY_BYTES || normalizedInput !== normalizedDecoded) {
    throw new CredentialEncryptionConfigError();
  }

  return decoded;
}

function credentialAad(userId: string) {
  return Buffer.from(
    `everpath:user-api-key:v${ENCRYPTION_VERSION}:${userId}:openai`,
    "utf8",
  );
}

export function encryptPersonalApiKey(
  apiKey: string,
  userId: string,
  environment: CredentialEnvironment = process.env,
): EncryptedCredential {
  const initializationVector = randomBytes(INITIALIZATION_VECTOR_BYTES);
  const cipher = createCipheriv(
    ALGORITHM,
    readMasterKey(environment),
    initializationVector,
  );
  cipher.setAAD(credentialAad(userId));

  const encryptedSecret = Buffer.concat([
    cipher.update(apiKey, "utf8"),
    cipher.final(),
  ]);

  return {
    encryptedSecret: encryptedSecret.toString("base64"),
    initializationVector: initializationVector.toString("base64"),
    authenticationTag: cipher.getAuthTag().toString("base64"),
    encryptionVersion: ENCRYPTION_VERSION,
  };
}

export function decryptPersonalApiKey(
  credential: EncryptedCredential,
  userId: string,
  environment: CredentialEnvironment = process.env,
) {
  const masterKey = readMasterKey(environment);

  try {
    if (credential.encryptionVersion !== ENCRYPTION_VERSION) {
      throw new CredentialDecryptionError();
    }

    const decipher = createDecipheriv(
      ALGORITHM,
      masterKey,
      Buffer.from(credential.initializationVector, "base64"),
    );
    decipher.setAAD(credentialAad(userId));
    decipher.setAuthTag(Buffer.from(credential.authenticationTag, "base64"));

    return Buffer.concat([
      decipher.update(Buffer.from(credential.encryptedSecret, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    if (error instanceof CredentialDecryptionError) throw error;
    throw new CredentialDecryptionError();
  }
}
