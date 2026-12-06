/**
 * 内联图标 · 零 npm 图标包（第 51 轮）
 *
 * 说明：原站点装配层用 lucide-react 展示图标。drop-in 为了「复制一个子目录即可调用」，
 * 把用到的图标换成本文件自绘的简化线性 SVG（24×24，stroke=currentColor）。
 * 这些是**展示层装饰**，不是 AOSP 真源资源，也不参与任何取值考据。
 * props 兼容 lucide 常用写法：size / strokeWidth / className / style。
 */
import React from 'react';

export type PortIconProps = React.SVGProps<SVGSVGElement> & { size?: number | string };

const Svg: React.FC<PortIconProps & { paths: string[]; circles?: [number, number, number][] }> = ({
  size = 24, strokeWidth = 2, paths, circles = [], ...rest
}) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
       strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...rest}>
    {paths.map((d, i) => <path key={i} d={d} />)}
    {circles.map(([cx, cy, r], i) => <circle key={'c' + i} cx={cx} cy={cy} r={r} fill="currentColor" stroke="none" />)}
  </svg>
);
export const AlertCircle: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 8v5', 'M12 17h.01']} />;
export const ArrowLeft: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M19 12H5', 'M12 19l-7-7 7-7']} />;
export const Bell: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0']} />;
export const Bookmark: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z']} />;
export const Check: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M20 6L9 17l-5-5']} />;
export const CheckCircle2: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M8 12l3 3 5-5']} />;
export const ChevronDown: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M6 9l6 6 6-6']} />;
export const ChevronLeft: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M15 18l-6-6 6-6']} />;
export const ChevronRight: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M9 18l6-6-6-6']} />;
export const ChevronUp: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M18 15l-6-6-6 6']} />;
export const Compass: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M16.2 7.8l-2.9 6.5-6.5 2.9 2.9-6.5 6.5-2.9Z']} />;
export const Download: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3']} />;
export const Edit3: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z']} />;
export const Heart: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z']} />;
export const Home: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10']} />;
export const Inbox: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M22 12h-6l-2 3h-4l-2-3H2', 'M5.4 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.4-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.8 1.1Z']} />;
export const Mail: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z', 'M22 6l-10 7L2 6']} />;
export const Menu: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M3 12h18', 'M3 6h18', 'M3 18h18']} />;
export const Moon: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z']} />;
export const Plus: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 5v14', 'M5 12h14']} />;
export const Search: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'M21 21l-4.3-4.3']} />;
export const Send: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7Z']} />;
export const Settings: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z', 'M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z']} />;
export const Share2: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', 'M8.6 13.5l6.8 4', 'M15.4 6.5l-6.8 4']} />;
export const Star: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1z']} />;
export const Sun: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z', 'M12 1v2', 'M12 21v2', 'M4.2 4.2l1.4 1.4', 'M18.4 18.4l1.4 1.4', 'M1 12h2', 'M21 12h2', 'M4.2 19.8l1.4-1.4', 'M18.4 5.6l1.4-1.4']} />;
export const Trash2: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M3 6h18', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', 'M10 11v6', 'M14 11v6']} />;
export const User: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z']} />;
export const X: React.FC<PortIconProps> = (p) => <Svg {...p} paths={['M18 6L6 18', 'M6 6l12 12']} />;
export const MoreVertical: React.FC<PortIconProps> = (p) => <Svg {...p} paths={[]} circles={[[12, 5, 1], [12, 12, 1], [12, 19, 1]]} />;
