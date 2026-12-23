// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { readSafeStorage, writeSafeStorage } from "./safe-storage";

/** 测试用存储键名。 */
const TEST_STORAGE_KEY = "scribdown-safe-storage-test";

afterEach(() => {
  localStorage.removeItem(TEST_STORAGE_KEY);
});

describe("safe-storage", () => {
  it("reads and writes values through ownerDocument.defaultView.localStorage", () => {
    expect(readSafeStorage(document, TEST_STORAGE_KEY)).toBeNull();

    writeSafeStorage(document, TEST_STORAGE_KEY, "1080px");
    expect(readSafeStorage(document, TEST_STORAGE_KEY)).toBe("1080px");
  });

  it("degrades safely when defaultView is absent", () => {
    /** 无关联窗口的 detached 文档。 */
    const detachedDocument = document.implementation.createHTMLDocument("detached");

    expect(() => writeSafeStorage(detachedDocument, TEST_STORAGE_KEY, "840px")).not.toThrow();
    expect(readSafeStorage(detachedDocument, TEST_STORAGE_KEY)).toBeNull();
  });

  it("degrades safely when localStorage access throws SecurityError", () => {
    /** 模拟受限沙箱环境抛出异常的 document。 */
    const restrictedDocument = {
      defaultView: {
        get localStorage(): Storage {
          throw new Error("SecurityError");
        }
      }
    } as unknown as Document;

    expect(() => writeSafeStorage(restrictedDocument, TEST_STORAGE_KEY, "dark")).not.toThrow();
    expect(readSafeStorage(restrictedDocument, TEST_STORAGE_KEY)).toBeNull();
  });
});
