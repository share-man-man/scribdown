// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { findAnchorTargetElement } from "./anchor";

afterEach(() => {
  document.body.innerHTML = "";
});

describe("findAnchorTargetElement", () => {
  it("finds elements by direct id match", () => {
    /** 测试用英文标题节点。 */
    const headingElement = document.createElement("h2");
    headingElement.id = "getting-started";
    document.body.appendChild(headingElement);

    expect(findAnchorTargetElement(document, "getting-started")).toBe(headingElement);
  });

  it("falls back to URI-decoded id for encoded Chinese anchors", () => {
    /** 测试用中文标题节点。 */
    const headingElement = document.createElement("h2");
    headingElement.id = "目录说明";
    document.body.appendChild(headingElement);

    /** URL 编码后的中文锚点 ID。 */
    const encodedAnchorId = encodeURIComponent("目录说明");
    expect(findAnchorTargetElement(document, encodedAnchorId)).toBe(headingElement);
  });

  it("returns null safely for empty or malformed URI-encoded anchor ids", () => {
    expect(findAnchorTargetElement(document, "")).toBeNull();
    expect(findAnchorTargetElement(document, "%E0%A4%A")).toBeNull();
    expect(findAnchorTargetElement(document, "missing-anchor")).toBeNull();
  });
});
