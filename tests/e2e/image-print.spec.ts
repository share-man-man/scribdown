import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import {
  IMAGE_CAPTION_CLASS_NAME,
  IMAGE_ELEMENT_CLASS_NAME,
  IMAGE_FIGURE_CLASS_NAME,
  IMAGE_FRAME_CLASS_NAME
} from "../../packages/shared/src/index";

/** 使用宿主的实际样式和打印正文容器，无需联网加载测试用图。 */
const fixtureUrl = pathToFileURL(resolve("tests/e2e/fixtures/print-preview.html")).href;

/**
 * 测量图片布局使用的 CSS 像素，便于比较预览、宽纸和窄纸。
 * @param page 正在验证的预览文档。
 */
function readImageSizes(page: Page) {
  return page.locator("article img").evaluateAll((images) =>
    images.map((image) => {
      /** 图片布局宽高已包含自然尺寸、作者宽度和容器宽度约束。 */
      const style = getComputedStyle(image);
      return [parseFloat(style.width), parseFloat(style.height)];
    })
  );
}

test("小图和作者指定尺寸保持不变，超出纸面的图片按比例适配", async ({ page }) => {
  await page.goto(fixtureUrl);
  await page.setViewportSize({ width: 540, height: 760 });
  await page.locator("article").evaluate(
    async (article, names) => {
      document.documentElement.style.setProperty("--scribdown-content-width", "100%");
      article.innerHTML = `<figure class="${names.figure}"><span class="${names.frame}"><img class="${names.img}"></span></figure>
        <p>行内 <img class="${names.img}"> <a href="#linked"><img class="${names.img}"></a></p>
        <img width="125"><img height="800">`;
      /** 块图比预览页宽，行内图和链接图很小，原生图包含作者指定宽度与超高两种情况。 */
      const dimensions = [
        [1040, 520],
        [42, 21],
        [64, 32],
        [300, 120],
        [240, 960]
      ];
      for (const [index, image] of Array.from(article.querySelectorAll("img")).entries()) {
        /** 生成带有明确固有尺寸的本地图片。 */
        const canvas = document.createElement("canvas");
        [canvas.width, canvas.height] = dimensions[index]!;
        image.src = canvas.toDataURL();
        await image.decode();
      }
    },
    {
      figure: IMAGE_FIGURE_CLASS_NAME,
      frame: IMAGE_FRAME_CLASS_NAME,
      img: IMAGE_ELEMENT_CLASS_NAME
    }
  );
  /** 用户正在窄列阅读时的实际布局。 */
  const preview = await readImageSizes(page);
  expect(preview[0]![0]).toBeLessThan(540);
  expect(preview.slice(1)).toEqual([
    [42, 21],
    [64, 32],
    [125, 50],
    [200, 800]
  ]);
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 950, height: 1300 });
  /** 宽纸能容纳比窄预览更大的原图；小图和作者尺寸继续由共享样式控制。 */
  const widePaper = await readImageSizes(page);
  expect(widePaper[0]![0]).toBeGreaterThan(preview[0]![0]);
  expect(widePaper[0]![0] / widePaper[0]![1]).toBeCloseTo(2);
  expect(widePaper.slice(1)).toEqual(preview.slice(1));
  await page.setViewportSize({ width: 350, height: 630 });
  /** 超出纸张的宽图/高图均缩小，仍放得下的图片保持屏幕尺寸。 */
  const printed = await readImageSizes(page);
  expect(printed[0]![0]).toBeLessThan(350);
  expect(printed[0]![0] / printed[0]![1]).toBeCloseTo(2);
  expect(printed.slice(1, 4)).toEqual(preview.slice(1, 4));
  expect(printed[4]![1]).toBeLessThanOrEqual(630);
  expect(printed[4]![1] / printed[4]![0]).toBeCloseTo(4);
});

test("长图和换行的图题共同装入纸面，图像不越过图框", async ({ page }) => {
  await page.goto(fixtureUrl);
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 600, height: 650 });
  await page.locator("article").evaluate(
    async (article, names) => {
      article.innerHTML = `<figure class="${names.figure}"><span class="${names.frame}"><img></span>
        <figcaption class="${names.caption}">${"需要换行的图片说明。".repeat(15)}</figcaption></figure>`;
      /** 生成远高于整页的竖图。 */
      const canvas = document.createElement("canvas");
      canvas.width = 450;
      canvas.height = 1800;
      /** 等待固有宽高可用后读取布局。 */
      const image = article.querySelector("img")!;
      image.src = canvas.toDataURL();
      await image.decode();
    },
    {
      figure: IMAGE_FIGURE_CLASS_NAME,
      frame: IMAGE_FRAME_CLASS_NAME,
      caption: IMAGE_CAPTION_CLASS_NAME
    }
  );
  /** 比较实际绘制区域与换行后图题的位置，防止图片覆盖图题或超出页底。 */
  const layout = await page.locator("figure").evaluate((figure) => {
    /** 图片的最终渲染边界。 */
    const image = figure.querySelector("img")!.getBoundingClientRect();
    /** 图框自身的边界。 */
    const frame = figure.firstElementChild!.getBoundingClientRect();
    /** 图题的最终排版区域。 */
    const caption = figure.querySelector("figcaption")!.getBoundingClientRect();
    return {
      width: image.width,
      height: image.height,
      bottom: image.bottom,
      frameBottom: frame.bottom,
      captionTop: caption.top,
      captionBottom: caption.bottom,
      captionHeight: caption.height
    };
  });
  expect(layout.height / layout.width).toBeCloseTo(4);
  expect(layout.bottom).toBeLessThanOrEqual(layout.frameBottom);
  expect(layout.frameBottom).toBeLessThan(layout.captionTop);
  expect(layout.captionHeight).toBeGreaterThan(30);
  expect(layout.captionBottom).toBeLessThanOrEqual(650);
});
