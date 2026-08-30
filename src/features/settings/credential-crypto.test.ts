import { randomBytes } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  CredentialDecryptionError,
  CredentialEncryptionConfigError,
  decryptPersonalApiKey,
  encryptPersonalApiKey,
} from "./credential-crypto";

const userId = "22000000-0000-4000-8000-000000000001";
const otherUserId = "22000000-0000-4000-8000-000000000002";
const environment = {
  USER_API_KEY_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
};

describe("personal API key encryption", () => {
  it("同一用户同一 Key 每次产生不同密文并可解密", () => {
    const first = encryptPersonalApiKey("sk-personal-secret", userId, environment);
    const second = encryptPersonalApiKey("sk-personal-secret", userId, environment);

    expect(first.encryptedSecret).not.toBe(second.encryptedSecret);
    expect(first.initializationVector).not.toBe(second.initializationVector);
    expect(decryptPersonalApiKey(first, userId, environment)).toBe("sk-personal-secret");
    expect(decryptPersonalApiKey(second, userId, environment)).toBe("sk-personal-secret");
    expect(JSON.stringify(first)).not.toContain("sk-personal-secret");
  });

  it("把密文绑定到用户与 Provider 上下文", () => {
    const credential = encryptPersonalApiKey("sk-personal-secret", userId, environment);

    expect(() => decryptPersonalApiKey(credential, otherUserId, environment)).toThrow(
      CredentialDecryptionError,
    );
  });

  it("拒绝被篡改的密文和认证标签", () => {
    const credential = encryptPersonalApiKey("sk-personal-secret", userId, environment);
    const tamperedCiphertext = Buffer.from(credential.encryptedSecret, "base64");
    tamperedCiphertext[0] ^= 1;

    expect(() => decryptPersonalApiKey(
      { ...credential, encryptedSecret: tamperedCiphertext.toString("base64") },
      userId,
      environment,
    )).toThrow(CredentialDecryptionError);

    expect(() => decryptPersonalApiKey(
      { ...credential, authenticationTag: randomBytes(16).toString("base64") },
      userId,
      environment,
    )).toThrow(CredentialDecryptionError);
  });

  it("拒绝错误、缺失或长度不正确的主密钥", () => {
    const credential = encryptPersonalApiKey("sk-personal-secret", userId, environment);
    const wrongEnvironment = {
      USER_API_KEY_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
    };

    expect(() => decryptPersonalApiKey(credential, userId, wrongEnvironment)).toThrow(
      CredentialDecryptionError,
    );
    expect(() => encryptPersonalApiKey("sk-personal-secret", userId, {})).toThrow(
      CredentialEncryptionConfigError,
    );
    expect(() => encryptPersonalApiKey("sk-personal-secret", userId, {
      USER_API_KEY_ENCRYPTION_KEY: randomBytes(16).toString("base64"),
    })).toThrow(CredentialEncryptionConfigError);
  });
});
