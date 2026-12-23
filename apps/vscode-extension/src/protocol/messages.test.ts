import {
  CONTENT_DENSITY_MIN,
  LocalePreference,
  SCRIBDOWN_THEME_DARK_CLASS_NAME
} from "@scribdown/shared";
import { describe, expect, it } from "vitest";
import {
  EXTENSION_TO_WEBVIEW_MESSAGE_TYPES,
  WEBVIEW_TO_EXTENSION_MESSAGE_TYPES,
  parseExtensionToWebviewMessage,
  parseWebviewToExtensionMessage
} from "./messages";

describe("VS Code preview message protocol parsers", () => {
  it("parses valid webview-to-extension messages and filters invalid optional fields", () => {
    /** 携带合法与非法混合字段的 PDF 导出消息。 */
    const exportMessage = parseWebviewToExtensionMessage({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf,
      renderId: 3,
      density: CONTENT_DENSITY_MIN,
      themeClassName: SCRIBDOWN_THEME_DARK_CLASS_NAME
    });
    expect(exportMessage).toEqual({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf,
      renderId: 3,
      density: CONTENT_DENSITY_MIN,
      themeClassName: SCRIBDOWN_THEME_DARK_CLASS_NAME
    });

    /** 携带越界 density 与未知主题类的 PDF 导出消息。 */
    const sanitizedExport = parseWebviewToExtensionMessage({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf,
      renderId: 4,
      density: 999,
      themeClassName: "unknown-theme"
    });
    expect(sanitizedExport).toEqual({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewExportPdf,
      renderId: 4,
      density: undefined,
      themeClassName: undefined
    });

    expect(
      parseWebviewToExtensionMessage({
        type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference,
        localePreference: LocalePreference.English
      })
    ).toEqual({
      type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference,
      localePreference: LocalePreference.English
    });

    expect(
      parseWebviewToExtensionMessage({
        type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewSetLocalePreference,
        localePreference: "invalid-locale"
      })
    ).toBeUndefined();

    expect(
      parseWebviewToExtensionMessage({
        type: WEBVIEW_TO_EXTENSION_MESSAGE_TYPES.previewOpenLink,
        href: ""
      })
    ).toBeUndefined();
  });

  it("parses valid extension-to-webview messages and rejects malformed payloads", () => {
    expect(
      parseExtensionToWebviewMessage({
        type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent,
        renderId: 1,
        renderedHtml: "<h1>Title</h1>"
      })
    ).toEqual({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.renderContent,
      renderId: 1,
      renderedHtml: "<h1>Title</h1>",
      baseHref: ""
    });

    expect(
      parseExtensionToWebviewMessage({
        type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewScroll,
        sourceLine: 12.5
      })
    ).toEqual({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewScroll,
      sourceLine: 12.5
    });

    expect(
      parseExtensionToWebviewMessage({
        type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.setPreviewCursor,
        sourceLine: Number.NaN
      })
    ).toBeUndefined();

    expect(
      parseExtensionToWebviewMessage({
        type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.scrollPreviewToAnchor,
        anchorId: "section-1"
      })
    ).toEqual({
      type: EXTENSION_TO_WEBVIEW_MESSAGE_TYPES.scrollPreviewToAnchor,
      anchorId: "section-1"
    });

    expect(parseExtensionToWebviewMessage({ type: "unknown-type" })).toBeUndefined();
    expect(parseExtensionToWebviewMessage(null)).toBeUndefined();
  });
});
