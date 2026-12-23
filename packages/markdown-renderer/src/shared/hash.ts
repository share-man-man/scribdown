/**
 * 确定性哈希与伪随机数工具：供边框手绘随机因子与 Mermaid 节点手绘种子共用，
 * 保证同一内容跨次渲染获得稳定一致的手绘扰动。
 */

/** FNV-1a 32 位哈希初始偏移基数。 */
const FNV1A_OFFSET_BASIS = 0x811c9dc5;

/** FNV-1a 32 位哈希素数乘子。 */
const FNV1A_PRIME = 0x01000193;

/**
 * 计算字符串的 FNV-1a 32 位无符号确定性哈希值。
 * @param input 待哈希的指纹字符串。
 * @returns 32 位无符号整数哈希值。
 */
export function hashStringFnv1a(input: string): number {
  /** 累积哈希状态，初始化为 FNV-1a 偏移基数。 */
  let hash = FNV1A_OFFSET_BASIS;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, FNV1A_PRIME);
  }

  return hash >>> 0;
}

/**
 * 创建基于 Mulberry32 的确定性伪随机数生成器。
 * @param seed 32 位无符号整数种子。
 * @returns 每次调用返回 `[0, 1)` 区间浮点数的生成器函数。
 */
export function createSeededRandom(seed: number): () => number {
  /** 内部滚动状态，保证每次取值互不相关且可重现。 */
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    /** 中间混淆值，提升低位分布均匀度。 */
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
