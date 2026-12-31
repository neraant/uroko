type SizeType = { width: number; height: number };

export function fitSize({ width, height }: SizeType, limit: SizeType): SizeType {
  const scale = Math.min(1, limit.width / width, limit.height / height);
  return { width: width * scale, height: height * scale };
}
